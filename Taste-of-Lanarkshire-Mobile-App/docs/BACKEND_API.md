# Backend API Documentation - Taste of Lanarkshire
**Last Updated**: 12/11/2025 
**Maintainer**: Yesulen

## Table of Contents
1. [Setup Instructions](#setup-instructions)
2. [Firestore Collections Overview](#firestore-collections-overview)
3. [API Usage by Role](#api-usage-by-role)
4. [Code Examples](#code-examples)
5. [Common Patterns](#common-patterns)
6. [Troubleshooting](#troubleshooting)


## Firestore Collections Overview

### Collection Structure
```
/businesses          → All registered businesses
/users               → Customer, business owner, and admin accounts
/reviews             → Customer reviews for businesses
/subscriptions       → Business subscription records
/admin_actions       → Audit log for admin moderation
```

### Data Flow Diagram
```
Customer App (Tom)
├─ Read: businesses (approved only)
├─ Read: reviews
├─ Write: reviews (new)
└─ Update: users (favourites)

Business App (Narayan)
├─ Write: businesses (registration)
├─ Read: businesses (own business)
├─ Read: analytics
└─ Write: subscriptions

Admin Panel (Alicja)
├─ Read: businesses (all, including pending)
├─ Update: businesses (approve/reject)
├─ Read: reviews (flagged)
└─ Write: admin_actions (audit log)

Auth (Daryna)
├─ Write: users (sign up)
├─ Read: users (login)
└─ Update: users (profile)
```

---

## API Usage by Role

### Customer App (Tom)

#### Import Required Functions
```javascript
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
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { db, auth } from '../config/firebaseConfig';
```

#### 1. Get All Approved Businesses (Map View)
```javascript
const getAllBusinesses = async () => {
  try {
    const q = query(
      collection(db, 'businesses'),
      where('status', '==', 'approved')
    );
    
    const snapshot = await getDocs(q);
    const businesses = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return businesses;
  } catch (error) {
    console.error('Error fetching businesses:', error);
    throw error;
  }
};
```

#### 2. Search Businesses with Filters
```javascript
const searchBusinesses = async (filters) => {
  try {
    let q = query(
      collection(db, 'businesses'),
      where('status', '==', 'approved')
    );
    
    // Apply filters
    if (filters.type) {
      q = query(q, where('type', '==', filters.type));
    }
    
    if (filters.town) {
      q = query(q, where('location.town', '==', filters.town));
    }
    
    if (filters.priceRange) {
      q = query(q, where('businessInfo.priceRange', '==', filters.priceRange));
    }
    
    const snapshot = await getDocs(q);
    let results = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Client-side filter for cuisine (Firestore limitation)
    if (filters.cuisine) {
      results = results.filter(business => 
        business.businessInfo.cuisine.includes(filters.cuisine)
      );
    }
    
    return results;
  } catch (error) {
    console.error('Error searching businesses:', error);
    throw error;
  }
};

// Usage example:
const restaurants = await searchBusinesses({
  type: 'restaurant',
  town: 'Lanark',
  priceRange: '££',
  cuisine: 'Italian'
});
```

#### 3. Get Business Details
```javascript
const getBusinessById = async (businessId) => {
  try {
    const docRef = doc(db, 'businesses', businessId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return {
        id: docSnap.id,
        ...docSnap.data()
      };
    } else {
      throw new Error('Business not found');
    }
  } catch (error) {
    console.error('Error fetching business:', error);
    throw error;
  }
};
```

#### 4. Get Business Reviews
```javascript
const getBusinessReviews = async (businessId, limitCount = 10) => {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('businessId', '==', businessId),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(q);
    const reviews = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return reviews;
  } catch (error) {
    console.error('Error fetching reviews:', error);
    throw error;
  }
};
```

#### 5. Add Review
```javascript
const addReview = async (businessId, rating, comment) => {
  try {
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      throw new Error('Must be logged in to leave a review');
    }
    
    // Get user display name
    const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
    const userName = userDoc.data()?.displayName || 'Anonymous';
    
    // Add review
    const reviewRef = await addDoc(collection(db, 'reviews'), {
      businessId,
      userId: currentUser.uid,
      userName,
      rating,
      comment,
      helpful: 0,
      status: 'pending', // Admin must approve
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    console.log('Review submitted:', reviewRef.id);
    return reviewRef.id;
    
  } catch (error) {
    console.error('Error adding review:', error);
    throw error;
  }
};
```

#### 6. Manage Favourites
```javascript
// Add to favourites
const addToFavourites = async (businessId) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Must be logged in');
    
    const userRef = doc(db, 'users', currentUser.uid);
    
    await updateDoc(userRef, {
      favourites: arrayUnion(businessId)
    });
    
    // Update business analytics
    const businessRef = doc(db, 'businesses', businessId);
    await updateDoc(businessRef, {
      'analytics.saves': increment(1)
    });
    
    console.log('Added to favourites');
  } catch (error) {
    console.error('Error adding favourite:', error);
    throw error;
  }
};

// Remove from favourites
const removeFromFavourites = async (businessId) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Must be logged in');
    
    const userRef = doc(db, 'users', currentUser.uid);
    
    await updateDoc(userRef, {
      favourites: arrayRemove(businessId)
    });
    
    const businessRef = doc(db, 'businesses', businessId);
    await updateDoc(businessRef, {
      'analytics.saves': increment(-1)
    });
    
    console.log('Removed from favourites');
  } catch (error) {
    console.error('Error removing favourite:', error);
    throw error;
  }
};

// Get user's favourites
const getUserFavourites = async () => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return [];
    
    const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
    const favouriteIds = userDoc.data()?.favourites || [];
    
    if (favouriteIds.length === 0) return [];
    
    // Fetch all favourite businesses
    const favourites = await Promise.all(
      favouriteIds.map(id => getBusinessById(id))
    );
    
    return favourites.filter(b => b !== null); // Remove any deleted businesses
  } catch (error) {
    console.error('Error fetching favourites:', error);
    throw error;
  }
};
```

---

### Business App (Narayan)

#### 1. Register New Business
```javascript
import { addDoc, serverTimestamp } from 'firebase/firestore';

const registerBusiness = async (businessData) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('User must be logged in');
    }

    const businessRef = await addDoc(collection(db, 'businesses'), {
      name: businessData.name,
      type: businessData.type,
      status: "pending", // Awaits admin approval
      
      location: {
        address: businessData.address,
        town: businessData.town,
        postcode: businessData.postcode,
        coordinates: {
          lat: businessData.latitude || 0,
          lng: businessData.longitude || 0
        }
      },
      
      businessInfo: {
        cuisine: businessData.cuisine,
        priceRange: businessData.priceRange,
        description: businessData.description,
        phoneNumber: businessData.phoneNumber,
        website: businessData.website || null,
      },
      
      media: {
        logo: businessData.logoUrl,
        photos: businessData.photoUrls || []
      },
      
      ownerId: currentUser.uid,
      subscriptionExpiry: businessData.subscriptionExpiry,
      
      analytics: {
        views: 0,
        saves: 0,
        clickThroughs: 0,
        lastUpdated: serverTimestamp()
      },
      
      verified: false,
      featured: false,
      avgRating: 0,
      reviewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    return businessRef.id;
  } catch (error) {
    console.error('Error registering business:', error);
    throw error;
  }
};
```

#### 2. Get Business Analytics
```javascript
const getBusinessAnalytics = async (businessId) => {
  try {
    const business = await getBusinessById(businessId);
    
    return {
      views: business.analytics.views,
      saves: business.analytics.saves,
      clickThroughs: business.analytics.clickThroughs,
      avgRating: business.avgRating,
      reviewCount: business.reviewCount,
      lastUpdated: business.analytics.lastUpdated
    };
  } catch (error) {
    console.error('Error fetching analytics:', error);
    throw error;
  }
};
```

#### 3. Update Business Info
```javascript
const updateBusinessInfo = async (businessId, updates) => {
  try {
    const businessRef = doc(db, 'businesses', businessId);
    
    await updateDoc(businessRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
    
    console.log('Business updated successfully');
  } catch (error) {
    console.error('Error updating business:', error);
    throw error;
  }
};

// Example usage:
await updateBusinessInfo('business123', {
  'businessInfo.description': 'New description',
  'businessInfo.phoneNumber': '01555 999999'
});
```

---

### Admin Panel (Alicja)

#### 1. Get Pending Businesses
```javascript
const getPendingBusinesses = async () => {
  try {
    const q = query(
      collection(db, 'businesses'),
      where('status', '==', 'pending')
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching pending businesses:', error);
    throw error;
  }
};
```

#### 2. Approve/Reject Business
```javascript
const moderateBusiness = async (businessId, action, reason = '') => {
  try {
    const businessRef = doc(db, 'businesses', businessId);
    
    await updateDoc(businessRef, {
      status: action === 'approve' ? 'approved' : 'rejected',
      verified: action === 'approve',
      updatedAt: serverTimestamp()
    });
    
    // Log admin action
    await addDoc(collection(db, 'admin_actions'), {
      adminId: auth.currentUser.uid,
      actionType: action === 'approve' ? 'approve_business' : 'reject_business',
      targetType: 'business',
      targetId: businessId,
      reason,
      timestamp: serverTimestamp()
    });
    
    console.log(`Business ${action}d successfully`);
  } catch (error) {
    console.error('Error moderating business:', error);
    throw error;
  }
};

// Usage:
await moderateBusiness('business123', 'approve');
await moderateBusiness('business456', 'reject', 'Incomplete information');
```

#### 3. Get Flagged Reviews
```javascript
const getFlaggedReviews = async () => {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('status', '==', 'flagged')
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching flagged reviews:', error);
    throw error;
  }
};
```

---

### Auth (Daryna)

#### Create User Profile After Sign Up
```javascript
import { doc, setDoc } from 'firebase/firestore';

const createUserProfile = async (userId, email, displayName, role = 'customer') => {
  try {
    await setDoc(doc(db, 'users', userId), {
      email,
      displayName,
      role, // 'customer' | 'business' | 'admin'
      preferences: {
        dietaryRestrictions: [],
        cuisinePreferences: [],
        pricePreference: '££'
      },
      favourites: [],
      createdAt: serverTimestamp()
    });
    
    console.log('User profile created');
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
};
```

---

## Common Patterns

### Pattern 1: Real-time Listeners (Optional)
if a document or collection changes, it automatically pushes updates to the app.
```javascript
import { onSnapshot } from 'firebase/firestore';

const listenToBusinessUpdates = (businessId, callback) => {
  const businessRef = doc(db, 'businesses', businessId);
  
  const unsubscribe = onSnapshot(businessRef, (doc) => {
    if (doc.exists()) {
      callback({ id: doc.id, ...doc.data() });
    }
  });
  
  return unsubscribe; // Call this to stop listening
};

// Usage in React:
useEffect(() => {
  const unsubscribe = listenToBusinessUpdates('business123', (business) => {
    setBusinessData(business);
  });
  
  return () => unsubscribe(); // Cleanup
}, []);
```

### Pattern 2: Batch Operations
This is useful when you want consistency across several updates (like updating several businesses at once).

```javascript
import { writeBatch } from 'firebase/firestore';

const batchUpdateBusinesses = async (updates) => {
  const batch = writeBatch(db);
  
  updates.forEach(({ businessId, data }) => {
    const ref = doc(db, 'businesses', businessId);
    batch.update(ref, data);
  });
  
  await batch.commit();
  console.log('Batch update complete');
};
```

### Pattern 3: Increment Analytics
To safely and atomically increase a numeric field, like view counts, likes, or points.
```javascript
import { increment } from 'firebase/firestore';

const trackBusinessView = async (businessId) => {
  try {
    const businessRef = doc(db, 'businesses', businessId);
    await updateDoc(businessRef, {
      'analytics.views': increment(1),
      'analytics.lastUpdated': serverTimestamp()
    });
  } catch (error) {
    console.error('Error tracking view:', error);
  }
};
```

---

## Troubleshooting

### Issue: "Missing or insufficient permissions"
**Solution**: Check Firestore Security Rules. In development with emulator, rules are bypassed. In production, ensure rules are configured.

### Issue: "Cannot read property of undefined"
**Solution**: Always check if document exists before accessing data:
```javascript
const docSnap = await getDoc(docRef);
if (docSnap.exists()) {
  const data = docSnap.data();
  // Use data safely
} else {
  console.log('Document not found');
}
```
### Issue: "Emulator not connecting"
**Solution**:
```bash
# Stop emulator
Ctrl+C

# Clear cache
rm -rf .firebase

# Restart
firebase emulators:start
```

### Issue: "Query requires an index"
**Solution**: Firestore will provide a link in the error message. Click it to create the index automatically, or add to `firestore.indexes.json`.


## Related Documentation
- [Firestore Schema](./FIRESTORE_SCHEMA.md)
- [Mock Data Sources](./MOCK_DATA_SOURCES.md)
- [Development Setup](./DEVELOPMENT_SETUP.md)