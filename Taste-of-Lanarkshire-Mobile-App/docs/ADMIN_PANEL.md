# Admin Panel — Specification & Status
*Last updated March 2026*

## Status: NOT BUILT

An `admin` role exists in the data model and security rules, but no admin UI has been built. This document describes what needs to be built, and how the existing backend already supports it.

---

## What the Admin Panel Needs to Do

### 1. Approve / Reject Businesses
When a business completes the 3-step setup, their document is created with `status: "pending"`. They will not appear on the customer-facing map or list until an admin sets `status: "approved"`.

The admin panel must be able to:
- List all businesses with `status: "pending"`
- View their details (name, type, location, cuisine, contact, opening hours, images)
- Approve them → sets `status: "approved"`, `verified: true`
- Reject them → sets `status: "rejected"` (optionally with a reason)
- Every action must also write a record to the `admin_actions` collection (immutable audit log)

### 2. Moderate Reviews
Customers can submit reviews, which are created with `status: "pending"`. They are not visible to other users until approved.

The admin panel must be able to:
- List reviews with `status: "pending"` or `status: "flagged"`
- Approve them → sets `status: "approved"`
- Remove them → sets `status: "removed"`
- Log each action in `admin_actions`

### 3. View the Audit Log
All admin actions are stored in `admin_actions`. The panel should allow admins to browse this log.

---

## What's Already Built (Backend)

Everything the admin UI needs already exists:

| Feature | Status |
|---|---|
| `admin` role in `users` collection | ✓ |
| Firestore security rules for admin access | ✓ |
| `admin_actions` collection (immutable audit log) | ✓ |
| `businesses.status` field (`pending`/`approved`/`rejected`) | ✓ |
| `reviews.status` field (`pending`/`approved`/`flagged`/`removed`) | ✓ |
| Code examples for all admin operations | ✓ (see `BACKEND_API.md`) |

---

## How to Create an Admin User

There is no UI for this — it must be done directly in Firestore.

1. The person signs up normally through the app (or create an account manually in Firebase Console → Authentication)
2. In Firestore, find their document in `/users/{uid}`
3. Manually set `role: "admin"`

The Firestore security rules check `users/{uid}.role == "admin"` to grant admin access.

> ⚠️ Do not give admin access to the `"business"` or `"customer"` role accounts — they have different permissions. Create a dedicated admin account.

---

## Recommended Approach for Building the Admin Panel

### Option A: Separate Web App (Recommended)
Build a simple web app (e.g. Next.js or plain React) that uses the Firebase Admin SDK or the same Firebase web SDK with an admin account. This keeps admin functionality completely separate from the mobile app.

Advantages:
- Admins use a browser, not a phone
- Easier to build data tables and moderation UIs on web
- No risk of accidentally bundling admin code into the customer-facing app

### Option B: Admin Tab in the Mobile App
Add an admin-only tab to the existing app that only renders when `role === 'admin'`.

Advantages:
- Reuses existing Firebase setup and context
- No additional project to maintain

Disadvantages:
- Admin UI in a mobile app is cramped
- Increases app bundle size for all users

---

## Firestore Queries the Admin Panel Needs

```typescript
// Pending businesses
query(collection(db, 'businesses'), where('status', '==', 'pending'))

// All businesses (any status)
collection(db, 'businesses')

// Pending reviews
query(collection(db, 'reviews'), where('status', '==', 'pending'))

// Flagged reviews
query(collection(db, 'reviews'), where('status', '==', 'flagged'))

// Audit log for a specific business
query(
  collection(db, 'admin_actions'),
  where('targetId', '==', businessId),
  orderBy('timestamp', 'desc')
)
```

See `BACKEND_API.md` → Admin Panel section for complete code examples including the `admin_actions` write.

---

## Security Rules Summary (Admin)

Admins have full read and write access to all collections. This is enforced by the `isAdmin()` function in `firestore.rules`:

```javascript
function isAdmin() {
  return userExists() &&
         get(userDocPath(request.auth.uid)).data.role == "admin";
}
```

The `admin_actions` collection is **create-only** even for admins — records cannot be updated or deleted, ensuring the audit log is tamper-proof.
