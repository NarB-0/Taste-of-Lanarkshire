# Backend API Documentation - Taste of Lanarkshire
**Last Updated**: March 2026
**Maintainer**: Yesulen

## Table of Contents
1. [Firestore Collections Overview](#firestore-collections-overview)
2. [API Usage by Role](#api-usage-by-role)
3. [Analytics Service](#analytics-service)
4. [Common Patterns](#common-patterns)
5. [Troubleshooting](#troubleshooting)


## Firestore Collections Overview

### Collection Structure
```
/businesses          → All registered businesses
/users               → Customer, business owner, and admin accounts
/reviews             → Customer reviews for businesses
/subscriptions       → Business subscription records (RevenueCat)
/admin_actions       → Audit log for admin moderation
/business_view_events → Internal only — Cloud Functions use only, no client access
```

### Import Path
Always import from `@/config/firebase`, **not** `../config/firebaseConfig`:
```typescript
import { db, auth } from '@/config/firebase';
```

### Data Flow Diagram
```
Customer App
├─ Read: businesses (approved only, client-side filtered)
├─ Read: reviews
├─ Write: reviews (new)
└─ Update: users (favourites) + analyticsService for counts

Business App
├─ Write: businesses (via BusinessRegistrationContext on setup)
├─ Read: businesses (own business)
├─ Read: analytics (via analyticsService subscriptions)
└─ Write: subscriptions (via RevenueCat purchase flow)

Admin Panel
├─ Read: businesses (all, including pending)
├─ Update: businesses (approve/reject)
├─ Read: reviews (flagged)
└─ Write: admin_actions (audit log)

Auth
├─ Write: users (sign up)
├─ Read: users (login)
└─ Update: users (profile)
```

---

## API Usage by Role

### Customer App

#### Import Required Functions
```typescript
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  documentId,
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { db, auth } from '@/config/firebase';
```

#### 1. Get All Approved Businesses (List / Map)
```typescript
const getAllBusinesses = async () => {
  const q = query(
    collection(db, 'businesses'),
    where('status', '==', 'approved')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
```

> All filtering (by area, type, price, cuisine, distance, promotion, open today) is done **client-side** after this single query. There is no server-side filtering beyond `status == approved`.

#### 2. Get Business Details
```typescript
const getBusinessById = async (businessId: string) => {
  const docRef = doc(db, 'businesses', businessId);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) throw new Error('Business not found');
  return { id: docSnap.id, ...docSnap.data() };
};
```

#### 3. Get Business Reviews
```typescript
const getBusinessReviews = async (businessId: string, limitCount = 10) => {
  const q = query(
    collection(db, 'reviews'),
    where('businessId', '==', businessId),
    where('status', '==', 'approved'),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
```

#### 4. Add Review
```typescript
const addReview = async (businessId: string, rating: number, comment: string) => {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Must be logged in to leave a review');

  const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
  const userName = userDoc.data()?.displayName || 'Anonymous';

  const reviewRef = await addDoc(collection(db, 'reviews'), {
    businessId,
    userId: currentUser.uid,
    userName,
    rating,
    comment,
    helpful: 0,
    status: 'pending', // Admin must approve before it becomes visible
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return reviewRef.id;
};
```

#### 5. Manage Favourites
The business detail screen (`_businessId_.tsx`) handles favourites. It updates `users/{uid}.favourites` and calls the analytics service to keep the business `analytics.favourites` count in sync.

```typescript
import {
  incrementBusinessFavourite,
  decrementBusinessFavourite,
} from '@/services/analyticsService';

// Add to favourites
const addToFavourites = async (businessId: string) => {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Must be logged in');

  const userRef = doc(db, 'users', currentUser.uid);
  await updateDoc(userRef, { favourites: arrayUnion(businessId) });
  await incrementBusinessFavourite(businessId); // updates analytics.favourites
};

// Remove from favourites
const removeFromFavourites = async (businessId: string) => {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Must be logged in');

  const userRef = doc(db, 'users', currentUser.uid);
  await updateDoc(userRef, { favourites: arrayRemove(businessId) });
  await decrementBusinessFavourite(businessId); // updates analytics.favourites
};

// Get user's favourite businesses — real-time (used by Favourites screen)
// Two nested onSnapshot listeners so the list updates instantly when
// the user favourites/unfavourites something on the detail screen.
useEffect(() => {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  // Step 1: watch the user doc for changes to their favourites array
  const unsubscribeUser = onSnapshot(
    doc(db, 'users', currentUser.uid),
    (docSnap) => {
      const favouriteIds: string[] = docSnap.data()?.favourites || [];

      // Guard against empty array — Firestore `in` query throws if empty
      if (favouriteIds.length === 0) {
        setRestaurants([]);
        return;
      }

      // Step 2: watch the matching business documents
      const q = query(
        collection(db, 'businesses'),
        where(documentId(), 'in', favouriteIds)
      );

      const unsubscribeBusinesses = onSnapshot(q, (snapshot) => {
        const now = new Date();
        const items = snapshot.docs.map((doc) => {
          const data = doc.data() as any;
          const promotionEnd = data.promotionEndDate?.toDate?.();
          const isPromotionActive =
            data.promotionExists === true && promotionEnd && promotionEnd > now;
          return {
            id: doc.id,
            name: data.name || data.businessInfo?.name || 'Unnamed',
            cuisine: data.businessInfo?.cuisine || data.cuisine || undefined,
            type: data.type || undefined,
            priceRange: data.businessInfo?.priceRange || data.priceRange || undefined,
            promotion: isPromotionActive ? data.promotion : undefined,
            promotionExists: isPromotionActive,
            image: data.media?.photos?.[0] || data.media?.logo || undefined,
            location: data.location || undefined,
          };
        });

        // Preserve add-order, newest first
        const ordered = favouriteIds
          .map(id => items.find(item => item.id === id))
          .filter(Boolean);
        setRestaurants([...ordered].reverse());
      });

      return () => unsubscribeBusinesses();
    }
  );

  return () => unsubscribeUser();
}, []);
```

> ⚠️ Firestore `in` queries support a maximum of **30 items**. Always guard against an empty array before running the query.

---

### Business App

#### 1. Register New Business
Business registration is handled by `BusinessRegistrationContext` across the 3-step setup flow. The final submit call is `submitBusiness()` from that context. The document structure written to Firestore is:

```typescript
// Written to /businesses/{auto-id}
{
  name: string,
  type: string,                  // e.g. "restaurant"
  status: "pending",             // awaits admin approval
  location: {
    address: string,
    town: string,
    postcode: string,
    coordinates: { lat: number, lng: number }
  },
  businessInfo: {
    cuisine: string[],
    priceRange: "£" | "££" | "£££",
    description: string,
    phoneNumber: string,
    website: string | null,
    openingHours: Record<string, { open: string, close: string, closed: boolean }>
  },
  media: {
    logo: string,     // Cloudinary URL (cloud name: dlizjqtu6)
    photos: string[]  // Cloudinary URLs
  },
  ownerId: string,              // Firebase Auth UID
  subscriptionActive: boolean,
  subscriptionExpiry: timestamp | null,
  promotion: "",
  promotionExists: false,
  promotionEndDate: null,
  analytics: {
    views: 0,
    favourites: 0,              // NOT saves — always use analytics.favourites
    lastUpdated: serverTimestamp()
  },
  analyticsDaily: {},           // Empty map, populated by Cloud Functions as views come in
  verified: false,
  featured: false,
  avgRating: 0,
  reviewCount: 0,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
}
```

#### 2. Update Business Info
Business owners can update their own business, but **cannot change** `status`, `verified`, `featured`, `avgRating`, `reviewCount`, `analytics`, or `analyticsDaily` — these are enforced by Firestore security rules.

```typescript
const updateBusinessInfo = async (businessId: string, updates: object) => {
  const businessRef = doc(db, 'businesses', businessId);
  await updateDoc(businessRef, {
    ...updates,
    updatedAt: serverTimestamp()
  });
};

// Example — updating description and phone:
await updateBusinessInfo('business123', {
  'businessInfo.description': 'New description',
  'businessInfo.phoneNumber': '01555 999999'
});
```

#### 3. Update Promotions
Promotions are managed from the business home dashboard. The fields sit at the top level of the business document:

```typescript
await updateDoc(doc(db, 'businesses', businessId), {
  promotion: "20% off on Fridays!",
  promotionExists: true,
  promotionEndDate: new Date('2026-06-01'), // or null for no expiry
});
```

---

### Admin Panel

#### 1. Get Pending Businesses
```typescript
const getPendingBusinesses = async () => {
  const q = query(
    collection(db, 'businesses'),
    where('status', '==', 'pending')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
```

#### 2. Approve / Reject Business
```typescript
const moderateBusiness = async (businessId: string, action: 'approve' | 'reject', reason = '') => {
  const businessRef = doc(db, 'businesses', businessId);
  await updateDoc(businessRef, {
    status: action === 'approve' ? 'approved' : 'rejected',
    verified: action === 'approve',
    updatedAt: serverTimestamp()
  });

  await addDoc(collection(db, 'admin_actions'), {
    adminId: auth.currentUser!.uid,
    actionType: action === 'approve' ? 'approve_business' : 'reject_business',
    targetType: 'business',
    targetId: businessId,
    reason,
    timestamp: serverTimestamp()
  });
};
```

#### 3. Get Flagged Reviews
```typescript
const getFlaggedReviews = async () => {
  const q = query(collection(db, 'reviews'), where('status', '==', 'flagged'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
```

---

### Auth

#### Create User Profile After Sign Up
```typescript
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

const createUserProfile = async (
  userId: string,
  email: string,
  displayName: string,
  role: 'customer' | 'business' = 'customer'
) => {
  await setDoc(doc(db, 'users', userId), {
    email,
    displayName,
    role,
    profileImage: null,
    preferences: {
      dietaryRestrictions: [],
      cuisinePreferences: [],
      pricePreference: '££'
    },
    favourites: [],
    isSetupComplete: role === 'customer', // business owners complete setup separately
    createdAt: serverTimestamp()
  });
};
```

---

## Analytics Service

All analytics interactions go through `@/services/analyticsService`. **Do not write directly to `analytics.*` or `analyticsDaily.*` fields from the app** — use these functions instead.

```typescript
import {
  trackBusinessView,
  incrementBusinessFavourite,
  decrementBusinessFavourite,
  subscribeToBusinessTotals,
  subscribeToViewsLast7Days,
} from '@/services/analyticsService';

// Track a profile view (deduplicated per app session — will only count once per businessId)
await trackBusinessView(businessId);

// Called when user favourites/unfavourites a business
await incrementBusinessFavourite(businessId);
await decrementBusinessFavourite(businessId);

// Real-time listener for total views and favourites (used by Analytics tab and Dashboard)
const unsubscribe = subscribeToBusinessTotals(uid, (totals) => {
  console.log(totals.views, totals.favourites);
});

// Real-time listener for last-7-days chart data
const unsubscribeViews = subscribeToViewsLast7Days(uid, (points) => {
  // points is an array of { label, views, dateKey }
});

// Clean up listeners on unmount
return () => { unsubscribe(); unsubscribeViews(); };
```

> `trackBusinessView` calls a Cloud Function (`recordBusinessView`) in production. If the function is unavailable, it falls back to a direct Firestore write. The Cloud Function also writes to `business_view_events` — client code never touches that collection.

---

## Common Patterns

### Real-time Listeners
```typescript
import { onSnapshot } from 'firebase/firestore';

const unsubscribe = onSnapshot(doc(db, 'businesses', businessId), (snap) => {
  if (snap.exists()) {
    setBusinessData({ id: snap.id, ...snap.data() });
  }
});

// In useEffect, return unsubscribe for cleanup
useEffect(() => {
  const unsub = onSnapshot(...);
  return () => unsub();
}, []);
```

### Batch Operations
```typescript
import { writeBatch } from 'firebase/firestore';

const batchUpdate = async (updates: { businessId: string; data: object }[]) => {
  const batch = writeBatch(db);
  updates.forEach(({ businessId, data }) => {
    batch.update(doc(db, 'businesses', businessId), data);
  });
  await batch.commit();
};
```

### Safe Document Reads
```typescript
const docSnap = await getDoc(docRef);
if (docSnap.exists()) {
  const data = docSnap.data();
  // safe to use data
} else {
  console.log('Document not found');
}
```

---

## Troubleshooting

### "Missing or insufficient permissions"
Check `firestore.rules`. In development with the emulator, make sure the emulator is actually running. In production, check which collection you're reading/writing and refer to the security rules summary in `FIRESTORE_SCHEMA.md`.

### "Cannot read property of undefined"
Always check `docSnap.exists()` before calling `.data()`. Also check that nested fields exist (e.g. `data.businessInfo?.cuisine`) before accessing them.

### "Emulator not connecting"
```bash
Ctrl+C   # stop emulator
rm -rf .firebase
firebase emulators:start
```

### "Query requires an index"
Firestore will include a direct link in the error message to create the index. Click it, or add the index manually to `firestore.indexes.json`.

### "analytics.saves is undefined"
The field is `analytics.favourites`, not `analytics.saves`. Old code and old docs used `saves` — this was a naming mistake. Always use `analytics.favourites`.

---

## Related Documentation
- [Firestore Schema](./FIRESTORE_SCHEMA.md)
- [API Architecture](./API_ARCHITECTURE.md)
- [Development Setup](./DEVELOPMENT_SETUP.md)
- [Mock Data Sources](./MOCK_DATA_SOURCES.md)
