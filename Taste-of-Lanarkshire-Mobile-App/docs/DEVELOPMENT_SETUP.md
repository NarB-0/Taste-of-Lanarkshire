# Development Setup - Taste of Lanarkshire
*Last updated March 2026*

## Prerequisites
- Node.js v18 or higher
- Firebase CLI: `npm install -g firebase-tools`
- Git
- Access to team repository
- For iOS builds: a Mac with Xcode

---

## Initial Setup (One-Time)

### 1. Clone Repository
```bash
git clone [YOUR_REPO_URL]
cd Taste-of-Lanarkshire-Mobile-App
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Firebase CLI Login
```bash
firebase login
```

### 4. Firebase Configuration

Copy the example config and fill in real values:
```bash
cp config/firebase.config.example.ts config/firebase.config.ts
```

Edit `config/firebase.config.ts` with your Firebase project credentials (get them from the Firebase Console → Project Settings → Your apps → Web app).

**NEVER commit `firebase.config.ts`.** It is already in `.gitignore`.

For local development you can also toggle `firebaseEmulatorConfig.enabled = true` in that file to use the local emulator instead of the real project.

---

## Running the App Locally

### Step 1: Start Firebase Emulators (Terminal 1)
```bash
firebase emulators:start
```

Keep this terminal running. You should see:
```
✔  All emulators ready! View at http://localhost:4000

┌───────────┬────────────────┬─────────────────────────────────┐
│ Emulator  │ Host:Port      │ View in Emulator UI             │
├───────────┼────────────────┼─────────────────────────────────┤
│ Auth      │ localhost:9099 │ http://localhost:4000/auth      │
│ Firestore │ localhost:8080 │ http://localhost:4000/firestore │
│ Functions │ localhost:5001 │ http://localhost:4000/functions │
└───────────┴────────────────┴─────────────────────────────────┘
```

### Step 2: Seed Mock Data (Terminal 2 — first time only)

Get `serviceAccountKey.json` from Yesulen and place it inside the `scripts/` folder.

```bash
node scripts/seedFirestore.js
```

This seeds 4 mock businesses, 5 users (customers, business owners, admin), and 2 subscriptions.

Verify data at: **http://localhost:4000/firestore**

If nothing appears, try:
```bash
$env:FIRESTORE_EMULATOR_HOST = "localhost:8080"   # Windows PowerShell
# or
export FIRESTORE_EMULATOR_HOST=localhost:8080      # Mac/Linux
node scripts/seedFirestore.js
```

### Step 3: Start the App (Terminal 3)
```bash
npx expo start --clear
```

For Android:
```bash
npx expo run:android
```

For iOS:
```bash
npx expo run:ios
```

---

## How Authentication & Routing Works

The app uses Firebase Auth with a `users` Firestore collection. After signup, a user document is created with a `role` field (`"customer"` or `"business"`).

On launch, `index.tsx` reads the auth state and routes as follows:

| Condition | Destination |
|---|---|
| Not logged in | Landing screen (login / sign up choice) |
| Customer | `/(tabs)/home` |
| Business + no active RevenueCat subscription | `/(auth)/business/setup/subscription` |
| Business + active subscription + `isSetupComplete == false` | `/(auth)/business/setup/step1` |
| Business + active subscription + setup complete | `/(business)/business_home` |

The business tab layout (`/(business)/_layout.tsx`) also re-checks the RevenueCat subscription on every mount. If the entitlement is inactive it redirects to the subscription screen.

### RevenueCat (Subscriptions)
Business subscriptions are managed via **RevenueCat** (`react-native-purchases`). The entitlement name is `"Taste of Lanarkshire Pro"`. After a successful purchase:
- A document is created in `/subscriptions`
- The business document gets `subscriptionActive: true` and `subscriptionExpiry: <date>`
- The app redirects to the setup flow

RevenueCat does **not** cancel subscriptions in-app. The Finances screen redirects users to the App Store / Play Store subscription management page to cancel.

---

## Daily Development Workflow

### Every Time You Start Coding:

**Terminal 1** (Keep running all day):
```bash
firebase emulators:start
```

**Terminal 2** (start when ready to test):
```bash
npx expo start
```

**Terminal 3** (only if you need fresh data):
```bash
# Stop emulator (Ctrl+C), then:
firebase emulators:start
node scripts/seedFirestore.js
```

---

## Running Tests

```bash
npm test                 # all unit tests
npm run test:ci          # CI mode, skips integration tests
```

Tests use Jest + React Testing Library. Mocks for `expo-router`, `AuthContext`, and `BusinessRegistrationContext` are in `__mocks__/`.

Key test files:
- `__tests__/analytics.test.tsx` — Analytics screen
- `__tests__/analyticsService.test.ts` — Analytics service functions
- `__tests__/my_business.test.tsx` — Business profile screen

---

## Project Structure (Key Files)
```
app/
├── index.tsx                        ← Entry point / auth router
├── (tabs)/                          ← Customer tab bar
│   ├── home.tsx                     ← Home screen (featured, search, tags)
│   ├── list.tsx                     ← List screen (filter modal, client-side filtering)
│   ├── map.tsx                      ← Map screen (OpenStreetMap tiles, same filter modal)
│   ├── profile/                     ← Customer profile, favourites
│   └── business/[businessId].tsx    ← Business detail screen
├── (business)/                      ← Business tab bar
│   ├── business_home.tsx            ← Dashboard (analytics summary, promotions)
│   ├── analytics.tsx                ← Analytics screen (chart, totals)
│   ├── finances.tsx                 ← Subscription management
│   └── profile/
│       ├── index.tsx                ← Profile menu
│       └── my_business.tsx          ← Edit business owner profile
└── (auth)/
    ├── customer/                    ← Customer login/signup
    └── business/
        ├── business_login.tsx
        ├── business_register.tsx
        └── setup/                   ← 3-step business setup + subscription screen
            ├── step1.tsx            ← Business name, category, cuisine, description
            ├── step2.tsx            ← Address, postcode, phone, website, map pin
            ├── step3.tsx            ← Opening hours, price range, logo, cover image
            └── subscription.tsx     ← RevenueCat purchase screen

config/
├── firebase.ts                      ← Firebase initialisation (Auth, Firestore, Functions)
├── firebase.config.ts               ← Credentials (gitignored)
└── firebase.config.example.ts       ← Template to copy

services/
└── analyticsService.ts              ← All analytics reads/writes go through here

contexts/
├── AuthContext.tsx                  ← Auth state, role, isSetupComplete
├── BusinessRegistrationContext.tsx  ← Multi-step setup form state + submitBusiness()
├── RestaurantFiltersContext.tsx      ← Shared filters between List and Map screens
└── ActiveTabContext.tsx             ← Highlights correct tab when on business detail screen

helpers/
└── business-home-helper.tsx         ← getCurrentBusiness() for dashboard

scripts/
└── seedFirestore.js                 ← Seed mock data into emulator
```

---

## Troubleshooting

### "Port 8080 already in use"
```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID [PID_NUMBER] /F

# Mac/Linux
lsof -ti:8080 | xargs kill -9
```

### "auth/api-key-expired"
Get a new `config/firebase.config.ts` from Yesulen and restart with `npx expo start --clear`.

### "Cannot connect to emulator"
Ensure `firebase emulators:start` is running and `firebaseEmulatorConfig.enabled = true` in your local `firebase.config.ts`.

### "No data showing in app"
Check http://localhost:4000/firestore. If empty, run `node scripts/seedFirestore.js`.

### "Subscription check keeps redirecting"
RevenueCat requires a real device or a properly configured development build to work. The emulator/simulator may not return valid subscription info. Test subscription flows on a physical device.

---

## Important Commands Reference
```bash
# Firebase
firebase emulators:start

# Expo
npx expo start --clear
npx expo run:android
npx expo run:ios

# Functions (if working on Cloud Functions)
npm run functions:build
npm run functions:serve

# Seeding
node scripts/seedFirestore.js

# Tests
npm test
npm run test:ci

# Git
git pull origin main
git checkout -b feature/my-feature
```

---

## Getting Help

| Topic | Contact |
|---|---|
| Firebase / backend / schema | Yesulen |
| Auth / user flows | Daryna |
| Frontend / UI | Jared (lead), Tom |
| QA / admin panel | Alicja |
| Business registration / subscription | Narayan |

### Documentation
- `FIRESTORE_SCHEMA.md` — database field reference
- `BACKEND_API.md` — code examples for all Firestore operations
- `API_ARCHITECTURE.md` — collection structure and data flow diagrams
- `TEAM_GUIDE.md` — quick reference for each role
- `FREE_MAP_SOLUTION.md` — map implementation details
