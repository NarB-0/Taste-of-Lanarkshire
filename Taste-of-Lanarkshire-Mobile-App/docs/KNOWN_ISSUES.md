# Known Issues & Incomplete Features
*Last updated March 2026*

This document lists bugs, incomplete features, and intentional gaps that a new developer should be aware of before making changes or extending the app.

All bugs that existed in the initial codebase have been fixed. The items below are either intentionally unbuilt features or minor quality issues that remain.

---

## Minor Issues

### 1. Profile images not validated before upload
**Files affected**: `app/(auth)/business/setup/step3.tsx`, `app/(business)/profile/my_business.tsx`, `app/(tabs)/profile/profile.tsx`

There is no client-side size or format validation before images are uploaded to Cloudinary. A user could upload a very large file, causing slow uploads or silent failures on poor connections.

**Suggested fix**: Add client-side image compression before upload using `expo-image-manipulator`. Resize to a sensible max dimension (e.g. 1200px) and compress to ~80% quality before passing the URI to the Cloudinary upload function.

---

## Intentionally Incomplete Features

### 2. Admin Panel — not built
There is an `admin` role in the data model, Firestore security rules, and schema, but no admin UI exists in the app. The `admin_actions` collection and all security rules are already in place.

A future developer needs to build an interface (recommended as a separate web app) that can:
- List and approve/reject pending businesses (`status: "pending"`)
- View and moderate flagged/pending reviews
- Browse the audit log in `admin_actions`

See `ADMIN_PANEL.md` for the full specification, required Firestore queries, and recommended approach.

---

### 3. Reviews — not built
The data model, security rules, and `BACKEND_API.md` code examples all support customer reviews. However no review UI exists — customers cannot currently write or read reviews from any screen. The `reviews` collection is empty.

A future developer needs to build:
- A review submission form on the business detail screen (`app/(tabs)/business/[businessId].tsx`)
- A review list on the same screen
- Admin moderation UI for pending and flagged reviews (links to item 2 above)

---

### 4. Nominatim User-Agent email should be updated before publishing
**File**: `app/(auth)/business/setup/step2.tsx`

The geocoding request in business setup step 2 sends this User-Agent header to Nominatim:
```
TasteofLanarkshire/1.0 (sh01tasteoflanarkshire@gmail.com)
```
OpenStreetMap's usage policy requires a valid contact email in the User-Agent. This should be updated to the team's long-term contact address before the app is published.
