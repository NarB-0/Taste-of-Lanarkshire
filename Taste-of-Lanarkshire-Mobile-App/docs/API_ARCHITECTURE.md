# API Architecture
**Backend Structure & Data Flow**
*Last updated March 2026*

## Collection Hierarchy
```
/businesses             → Main business listings
/users                  → User accounts & profiles
/reviews                → Customer reviews
/subscriptions          → Business subscription records (RevenueCat)
/admin_actions          → Admin moderation audit log
/business_view_events   → Internal only — Cloud Functions read/write, no client access
```

---

## Collection Paths & Document Structure

### 1. `/businesses` Collection

**Path**: `/businesses/{businessId}`

**Document Structure**:
```javascript
{
  // Basic Info
  name: string,
  type: "restaurant" | "cafe" | "coffee_shop" | "pub" | "bar" | "takeaway",
  status: "pending" | "approved" | "rejected",

  // Location
  location: {
    address: string,
    town: string,
    postcode: string,
    coordinates: { lat: number, lng: number }
  },

  // Business Details
  businessInfo: {
    cuisine: string[],
    priceRange: "£" | "££" | "£££",
    description: string,
    phoneNumber: string,
    website: string | null,
    openingHours: Record<string, { open: string, close: string, closed: boolean }> | null
  },

  // Media (Cloudinary URLs — cloud name: dlizjqtu6)
  media: {
    logo: string,
    photos: string[]
  },

  // Promotions (managed from business dashboard)
  promotion: string,           // e.g. "20% off on Fridays!"
  promotionExists: boolean,    // whether the promotion is active
  promotionEndDate: timestamp | null,

  // Ownership & Subscription (RevenueCat)
  ownerId: string,
  subscriptionActive: boolean,
  subscriptionExpiry: timestamp | null,

  // Analytics (read-only from client — write via analyticsService only)
  analytics: {
    views: number,
    favourites: number,
    lastUpdated: timestamp
  },

  // Daily view counts for chart (managed by Cloud Functions)
  analyticsDaily: {
    "YYYY-MM-DD": number,
    ...
  },

  // Status Flags (admin-controlled — cannot be changed by business owner)
  verified: boolean,
  featured: boolean,
  avgRating: number,
  reviewCount: number,

  createdAt: timestamp,
  updatedAt: timestamp
}
```

**How data is queried**:

All three customer-facing screens (Home, List, Map) fetch with a single query:
```
where('status', '==', 'approved')
```

All subsequent filtering — by area, type, price range, cuisine, distance, open today, promotion — is done **client-side** after fetching all approved businesses. There are no additional server-side query filters applied.

The map additionally silently skips any businesses that are missing valid numeric `coordinates.lat` / `coordinates.lng`.


### 2. `/users` Collection

**Path**: `/users/{userId}`

**Document Structure**:
```javascript
{
  // Document ID matches Firebase Auth UID
  email: string,
  displayName: string,
  role: "customer" | "business" | "admin",
  profileImage: string | null,    // Cloudinary URL
  isSetupComplete: boolean,       // false for business until 3-step setup is done
  preferences: {
    dietaryRestrictions: string[],
    cuisinePreferences: string[],
    pricePreference: "£" | "££" | "£££"
  },
  favourites: string[],           // array of businessId references
  createdAt: timestamp
}
```

**Getting favourites** (two-step):
```javascript
// Step 1: get the array of IDs
GET /users/{userId}  →  favourites: ["biz1", "biz2"]

// Step 2: batch fetch (guard against empty array first)
if (favourites.length > 0) {
  query(collection(db, 'businesses'), where(documentId(), 'in', favourites))
}
```

> ⚠️ Firestore `in` supports max **30 items**. Always guard against an empty array — the query throws if the array is empty.


### 3. `/reviews` Collection

**Path**: `/reviews/{reviewId}`

```javascript
{
  businessId: string,
  userId: string,
  userName: string,       // denormalised
  rating: number,         // 1–5
  comment: string,
  helpful: number,
  status: "pending" | "approved" | "flagged" | "removed",
  createdAt: timestamp,
  updatedAt: timestamp
}
```


### 4. `/subscriptions` Collection

**Path**: `/subscriptions/{subscriptionId}`

```javascript
{
  businessId: string,
  status: "active" | "expired" | "cancelled",
  startDate: timestamp,
  endDate: timestamp | null,
  paymentMethod: "RevenueCat",
  amount: number,           // 50
  currency: "GBP",
  createdAt: timestamp
}
```


### 5. `/admin_actions` Collection

```javascript
{
  adminId: string,
  actionType: "approve_business" | "reject_business" | "remove_review" | "flag_review",
  targetType: "business" | "review",
  targetId: string,
  reason: string | null,
  timestamp: timestamp
}
```

**Immutable** — update and delete are blocked by security rules.


### 6. `/business_view_events` Collection

Internal collection. All client reads and writes are blocked (`allow read, write: if false`). Only Cloud Functions interact with this collection.

---

## Data Flow Diagrams

### Customer Flow: Browse & Favourite
```
[User opens app]
      ↓
[Home screen]
  query(businesses, status==approved)
  → filter featured==true → show up to 6 featured cards
  → extract all cuisine values → show tag chips
      ↓
[User taps cuisine tag or submits search]
  → navigate to List screen with tag/query pre-filled
      ↓
[List / Map screen]
  query(businesses, status==approved)
  → all filtering done client-side
      ↓
[User taps a business]
  getDoc(businesses/{businessId})
  trackBusinessView(businessId)   ← via analyticsService
  getDoc(users/{uid})             ← check if already favourited
      ↓
[User taps favourite heart]
  updateDoc(users/{uid}, { favourites: arrayUnion(businessId) })
  incrementBusinessFavourite(businessId)  ← via analyticsService
```

### Business Flow: Registration
```
[Business owner signs up]
  signUp(email, password, 'business')
  → POST /users/{uid}  role: "business", isSetupComplete: false
      ↓
[Subscription screen]
  Purchases.getOfferings()
  Purchases.purchasePackage(yearlyPackage)
  → POST /subscriptions
  → PATCH /businesses/{businessId}  subscriptionActive: true
      ↓
[3-step setup (step1 → step2 → step3)]
  Step 1: businessName, category, cuisine[], description
  Step 2: address, postcode, phone, website, lat/lng (geocoded via Nominatim)
  Step 3: openingHours, priceRange, logo (Cloudinary), coverImage (Cloudinary)
  → POST /businesses   status: "pending"
  → PATCH /users/{uid}  isSetupComplete: true
      ↓
[Business home dashboard]
```

### Business Flow: Analytics
```
[Business opens Analytics tab]
  subscribeToBusinessTotals(uid, callback)
  subscribeToViewsLast7Days(uid, callback)
  → real-time listeners on /businesses where ownerId==uid
  → aggregates analytics.views, analytics.favourites across all owned businesses
  → builds 7-day chart from analyticsDaily map
```

### Admin Flow: Moderation
```
[Admin logs in]
  query(businesses, status==pending)
      ↓
[Approves business]
  updateDoc(businesses/{id}, { status: "approved", verified: true })
  addDoc(admin_actions, { actionType: "approve_business", ... })
```

---

## Security Rules Summary

Rules are in `firestore.rules`. This is the live, deployed implementation.

| Collection | Public read | Auth read | Owner write | Admin write |
|---|---|---|---|---|
| users | ✗ | own doc only | own doc (role/createdAt locked) | any doc |
| businesses | approved only | own (any status) | own (status/verified/featured/avgRating/reviewCount/analytics/analyticsDaily locked) | any field |
| reviews | approved only | own | own (status/helpful locked) | any field |
| subscriptions | ✗ | own business's | create only (RevenueCat/GBP) | update/delete |
| admin_actions | ✗ | ✗ | ✗ | create only, immutable |
| business_view_events | ✗ | ✗ | ✗ | Cloud Functions only |

---

## Required Composite Indexes

Defined in `firestore.indexes.json`:

```
businesses: (status, type, location.town, avgRating DESC)
businesses: (status, createdAt DESC)
businesses: (ownerId, createdAt DESC)
businesses: (status, type)
businesses: (status, location.town)
reviews:    (businessId, status, createdAt DESC)
reviews:    (businessId, createdAt DESC)
reviews:    (userId, createdAt DESC)
reviews:    (status, createdAt DESC)
subscriptions: (businessId, status)
admin_actions: (targetId, timestamp DESC)
```

---

## Related Documentation
- [Firestore Schema Details](./FIRESTORE_SCHEMA.md)
- [Code Examples](./BACKEND_API.md)
- [Team Guide](./TEAM_GUIDE.md)
- [Development Setup](./DEVELOPMENT_SETUP.md)
