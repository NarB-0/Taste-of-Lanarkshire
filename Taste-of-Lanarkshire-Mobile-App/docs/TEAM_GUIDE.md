# Backend Guide for Team
*Last updated March 2026 — Yesulen*

## What's Built

### 1. Firestore Database
5 client-accessible collections + 1 internal collection:
- **businesses** — All restaurants/cafes/pubs
- **users** — Customer, business owner, and admin accounts
- **reviews** — Customer reviews
- **subscriptions** — RevenueCat payment records
- **admin_actions** — Moderation audit log (immutable)
- **business_view_events** — Internal only (Cloud Functions only, no client access)

### 2. Analytics Service
`services/analyticsService.ts` wraps all analytics reads and writes. **Do not write directly to `analytics.*` or `analyticsDaily.*` fields.** Always use the service functions.

### 3. Shared Filter Context
`contexts/RestaurantFiltersContext.tsx` holds the shared filter state (search query, tags, price range, distance, area, business types, etc.) that is shared between the **List** and **Map** screens. If you update filter logic, check both screens.

### 4. Subscription Flow
Subscriptions use **RevenueCat** (`react-native-purchases`). The entitlement is called `"Taste of Lanarkshire Pro"`. The subscription screen and the business tab layout both check this entitlement on mount.

---

## Correct Import Path

Always use:
```typescript
import { db, auth } from '@/config/firebase';
```

**Not** `../config/firebaseConfig` — that path is outdated.

---

## How to Use (By Role)

### Tom — Customer App
**What you need**: Display businesses, handle reviews, manage favourites

**Key files**:
- `app/(tabs)/home.tsx` — featured businesses, cuisine tag chips, search bar
- `app/(tabs)/list.tsx` — full list with filter modal (client-side filtering)
- `app/(tabs)/map.tsx` — map view with same filter modal
- `app/(tabs)/business/[businessId].tsx` — business detail + favourites toggle
- `app/(tabs)/profile/favourites.tsx` — user's saved businesses

**Key patterns**:
- All business fetches use `where('status', '==', 'approved')`, rest is client-side
- Favourites use `analyticsService.incrementBusinessFavourite` / `decrementBusinessFavourite` — do not write to `analytics.favourites` directly
- Guard against empty `favourites` array before running `documentId() in` query


### Narayan — Business App
**What you need**: Business registration, dashboard, promotions, subscription

**Key files**:
- `app/(auth)/business/setup/step1.tsx` — name, category, cuisine, description
- `app/(auth)/business/setup/step2.tsx` — address, map pin (Nominatim geocoding)
- `app/(auth)/business/setup/step3.tsx` — hours, price, images (Cloudinary: `dlizjqtu6`)
- `app/(auth)/business/setup/subscription.tsx` — RevenueCat purchase
- `app/(business)/business_home.tsx` — dashboard, promotions editor
- `contexts/BusinessRegistrationContext.tsx` — holds form state across steps

**Key patterns**:
- Use `submitBusiness()` from `BusinessRegistrationContext` to write the final business document
- Images upload to Cloudinary — cloud name must be `dlizjqtu6`
- Promotion fields (`promotion`, `promotionExists`, `promotionEndDate`) are top-level on the business doc
- Business owners cannot update `status`, `verified`, `featured`, `analytics.*`, or `analyticsDaily.*` — the security rules block it


### Daryna — Auth
**What you need**: Create user profiles after sign up, read user roles

**Key files**:
- `contexts/AuthContext.tsx` — `user`, `role`, `loading`, `isSetupComplete`, `signIn`, `signUp`, `logOut`
- `app/(auth)/customer/login.tsx` / `signup.tsx`
- `app/(auth)/business/business_login.tsx` / `business_register.tsx`

**Key patterns**:
- `signUp()` creates the Firebase Auth user and the Firestore `users/{uid}` document
- Set `isSetupComplete: false` for business users on signup — it gets set to `true` after the 3-step setup
- `role` is read from `users/{uid}.role` in Firestore, not from Auth custom claims


### Alicja — Admin / QA
**What you need**: Approve/reject businesses, moderate reviews

**Key files**:
- `BACKEND_API.md` — Section "Admin Panel" for code examples

**Key patterns**:
- Read pending businesses: `where('status', '==', 'pending')`
- Approving sets `status: "approved"` and `verified: true`
- Every moderation action should also write to `/admin_actions` (immutable audit log)
- Flagged reviews: `where('status', '==', 'flagged')`

---

## Setup (Once)

### Step 1: Firebase config
Copy `config/firebase.config.example.ts` → `config/firebase.config.ts` and fill in real values from Firebase Console.

**DO NOT COMMIT this file.** It is in `.gitignore`.

### Step 2: Start Emulator
```bash
firebase emulators:start
```

Keep this running while you develop.

### Step 3: Add Test Data (First Time Only)
Get `serviceAccountKey.json` from Yesulen and put it in the `scripts/` folder, then:
```bash
node scripts/seedFirestore.js
```

### Step 4: View Data
Open: **http://localhost:4000/firestore**

---

## Common Questions

**Q: Where do I import `db` and `auth` from?**
`import { db, auth } from '@/config/firebase';`

**Q: What fields does each collection have?**
See `FIRESTORE_SCHEMA.md`.

**Q: How do I track a business view / update favourite count?**
Use functions from `@/services/analyticsService` — don't write to `analytics.*` directly.

**Q: Why is the analytics field called `favourites` not `saves`?**
The original spec said `saves` but the implementation uses `favourites`. Old code and old docs that say `saves` are wrong.

**Q: Can a business owner update their own `status` or `verified` field?**
No — the Firestore security rules block it. Only admins can change those fields.

**Q: Emulator not connecting?**
Make sure `firebase emulators:start` is running and `firebaseEmulatorConfig.enabled = true` in `config/firebase.config.ts`.

**Q: No data showing?**
Run `node scripts/seedFirestore.js`.

**Q: RevenueCat not working in the simulator?**
RevenueCat requires a real device or a development build with proper configuration. The simulator will not return a valid subscription.

---

## All Documentation Files

| File | Purpose |
|---|---|
| `FIRESTORE_SCHEMA.md` | Database field reference — what exists and what it means |
| `BACKEND_API.md` | Copy-paste code examples for all Firestore operations |
| `API_ARCHITECTURE.md` | Collection structure, data flow diagrams, security rules |
| `DEVELOPMENT_SETUP.md` | Full setup instructions, project structure, daily workflow |
| `FREE_MAP_SOLUTION.md` | Map screen implementation — OpenStreetMap, filtering, distance |
| `LOCATION_TESTING.md` | How to test location features on device/emulator |
| `MOCK_DATA_SOURCES.md` | What mock data is seeded and why |
| `TEAM_GUIDE.md` | This file — quick reference per role |
