# Firestore Schema Design - Taste of Lanarkshire

## Core Collections

### users
Purpose: Store customer accounts and preferences

- **userId** (document ID, auto-generated)
- email: string
- displayName: string
- role: "customer" | "business" | "admin"
- createdAt: timestamp
- isSetupCompleted: boolean
- profileImage: string (optional)
- preferences: {
  - dietaryRestrictions: string[] // e.g., ["vegetarian", "gluten-free"]
  - cuisinePreferences: string[] // e.g., ["Italian", "Scottish"]
  - pricePreference: string // "£", "££", "£££"
}
- favourites: string[] // array of businessId references

---

### businesses
Purpose: Store registered business/venue information

- **businessId** (document ID, auto-generated)
- name: string
- type: "restaurant" | "cafe" | "coffee_shop" | "pub" | "bar" | "takeaway"
- status: "pending" | "approved" | "rejected" // for admin moderation
- 
**location**: {
  - address: string
  - town: string // within Lanarkshire only
  - postcode: string
  - coordinates: { lat: number, lng: number }
}

**businessInfo**: {
  - cuisine: string[] // e.g., ["Italian", "Pizza", "Pasta"]
  - priceRange: "£" | "££" | "£££"
  - description: string
  - phoneNumber: string
  - website: string (optional)
  - openingHours: object (optional for MVP)
}

**media**: {
  - logo: string (URL)
  - photos: string[] (URLs)
}

- ownerId: string // references users collection (business owner)
- subscriptionExpiry: timestamp (nullable)

**analytics**: { // Should have feature
  - views: number
  - saves: number // times added to favourites
  - clickThroughs: number // clicks to website/phone
  - lastUpdated: timestamp
}

- verified: boolean // admin approval flag
- featured: boolean // for promotions (could have)
- avgRating: number // calculated from reviews
- reviewCount: number
- createdAt: timestamp
- updatedAt: timestamp

---

### reviews
Purpose: Store customer reviews (must have MVP)

- **reviewId** (document ID, auto-generated)
- businessId: string (indexed)
- userId: string (indexed)
- userName: string // denormalized for display
- rating: number (1-5)
- comment: string
- helpful: number // count of "helpful" votes (could have)
- status: "pending" | "approved" | "flagged" | "removed" // admin moderation
- createdAt: timestamp
- updatedAt: timestamp

**Composite index needed**: (businessId, createdAt) for efficient queries

(A composite index is basically a small data structure that Firestore builds internally to sort and filter efficiently on multiple fields at once.)

---

### subscriptions
Purpose: Track business subscription payments (must have)

- **subscriptionId** (document ID, auto-generated)
- businessId: string (indexed)
- status: "active" | "expired" | "cancelled"
- startDate: timestamp
- endDate: timestamp
- paymentMethod: string // Stripe payment ID reference
- amount: number
- currency: "GBP"
- createdAt: timestamp

---

### admin_actions (should have)
Purpose: Audit trail for admin moderation

- **actionId** (document ID, auto-generated)
- adminId: string
- actionType: "approve_business" | "reject_business" | "remove_review" | "flag_review"
- targetType: "business" | "review"
- targetId: string
- reason: string (optional)
- timestamp: timestamp

---

## Future Collections (Post-MVP)

### promotions (could have)
- promotionId
- businessId
- title, description
- validFrom, validUntil
- discountType, discountValue

### events (won't have in initial scope)
- eventId
- businessId
- eventName, description
- dateTime, location

### tourist_attractions (won't have in initial scope)
- attractionId
- name, description, location, category

---

## Data Access Patterns & Indexes

### Customer App Queries
1. **Search businesses with filters**
   - Collection: `businesses`
   - Filters: `type`, `cuisine`, `priceRange`, `town`
   - Composite index: (status=="approved", type, town, avgRating DESC)

2. **Get user favourites**
   - Get user doc → read `favourites` array
   - Batch get business docs using favourites IDs

3. **Get business reviews**
   - Collection: `reviews`
   - Query: `where('businessId', '==', id).where('status', '==', 'approved').orderBy('createdAt', 'desc')`

### Business Dashboard Queries
1. **Get business analytics**
   - Document: `businesses/{businessId}`
   - Read `analytics` subcollection or field

2. **Get subscription status**
   - Collection: `subscriptions`
   - Query: `where('businessId', '==', id).where('status', '==', 'active')`

### Admin Queries
1. **Get pending businesses**
   - Query: `businesses.where('status', '==', 'pending')`

2. **Get flagged reviews**
   - Query: `reviews.where('status', '==', 'flagged')`

---

## Security Considerations (Future Sprint)
- Firestore Security Rules needed for:
  - Users can only edit their own profile
  - Business owners can only edit their own business
  - Only admins can change business status
  - Reviews require authenticated users