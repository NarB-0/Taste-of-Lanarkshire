const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();


// ===== MOCK DATA =====
const mockBusinesses = [
  {
    name: "The Highland Haggis",
    type: "restaurant",
    status: "approved",
    location: {
      address: "123 Main Street",
      town: "Lanark",
      postcode: "ML11 9XX",
      coordinates: { lat: 55.6742, lng: -3.7778 }
    },
    businessInfo: {
      cuisine: ["Scottish", "Traditional"],
      priceRange: "££",
      description: "Authentic Scottish cuisine with locally sourced ingredients. Family-friendly atmosphere.",
      phoneNumber: "01555 123456",
      website: "https://example.com"
    },
    media: {
      logo: "https://placehold.co/200x200/2563eb/white?text=HH",
      photos: [
        "https://placehold.co/800x600/2563eb/white?text=Restaurant",
        "https://placehold.co/800x600/2563eb/white?text=Food"
      ]
    },
    ownerId: "owner_001",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 142,
      saves: 23,
      clickThroughs: 15,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: true,
    avgRating: 4.5,
    reviewCount: 8,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "Bella Italia Ristorante",
    type: "restaurant",
    status: "approved",
    location: {
      address: "45 High Street",
      town: "Hamilton",
      postcode: "ML3 6XX",
      coordinates: { lat: 55.7781, lng: -4.0364 }
    },
    businessInfo: {
      cuisine: ["Italian", "Pizza", "Pasta"],
      priceRange: "££",
      description: "Wood-fired pizzas and homemade pasta. Cozy Italian dining experience.",
      phoneNumber: "01698 234567",
      website: null
    },
    media: {
      logo: "https://placehold.co/200x200/dc2626/white?text=BI",
      photos: [
        "https://placehold.co/800x600/dc2626/white?text=Pizza",
        "https://placehold.co/800x600/dc2626/white?text=Interior"
      ]
    },
    ownerId: "owner_002",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 89,
      saves: 12,
      clickThroughs: 7,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: false,
    avgRating: 4.2,
    reviewCount: 5,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "The Cozy Corner Cafe",
    type: "cafe",
    status: "approved",
    location: {
      address: "78 Park Avenue",
      town: "East Kilbride",
      postcode: "G74 1XX",
      coordinates: { lat: 55.7644, lng: -4.1770 }
    },
    businessInfo: {
      cuisine: ["Cafe", "British", "Breakfast"],
      priceRange: "£",
      description: "Local cafe serving breakfast, lunch, and specialty coffee. Perfect spot for a morning meetup.",
      phoneNumber: "01355 345678",
      website: "https://example.com/cozy"
    },
    media: {
      logo: "https://placehold.co/200x200/059669/white?text=CC",
      photos: [
        "https://placehold.co/800x600/059669/white?text=Cafe",
        "https://placehold.co/800x600/059669/white?text=Coffee"
      ]
    },
    ownerId: "owner_003",
    subscriptionExpiry: null,
    analytics: {
      views: 56,
      saves: 8,
      clickThroughs: 4,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: false,
    avgRating: 4.7,
    reviewCount: 12,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "Dragon Palace Chinese",
    type: "restaurant",
    status: "approved",
    location: {
      address: "92 Station Road",
      town: "Lanark",
      postcode: "ML11 7XX",
      coordinates: { lat: 55.6750, lng: -3.7800 }
    },
    businessInfo: {
      cuisine: ["Chinese", "Asian"],
      priceRange: "££",
      description: "Traditional Chinese cuisine with takeaway and dine-in options. Family recipes passed down generations.",
      phoneNumber: "01555 456789",
      website: null
    },
    media: {
      logo: "https://placehold.co/200x200/ca8a04/white?text=DP",
      photos: [
        "https://placehold.co/800x600/ca8a04/white?text=Chinese",
        "https://placehold.co/800x600/ca8a04/white?text=Dining"
      ]
    },
    ownerId: "owner_004",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 103,
      saves: 15,
      clickThroughs: 22,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: false,
    avgRating: 4.3,
    reviewCount: 9,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "The Oak & Thistle Pub",
    type: "pub",
    status: "approved",
    location: {
      address: "15 Bridge Street",
      town: "Hamilton",
      postcode: "ML3 7XX",
      coordinates: { lat: 55.7790, lng: -4.0380 }
    },
    businessInfo: {
      cuisine: ["Pub Food", "British"],
      priceRange: "££",
      description: "Traditional Scottish pub with live music on weekends. Wide selection of local ales and whiskies.",
      phoneNumber: "01698 567890",
      website: "https://example.com/oakandthistle"
    },
    media: {
      logo: "https://placehold.co/200x200/7c3aed/white?text=OT",
      photos: [
        "https://placehold.co/800x600/7c3aed/white?text=Pub",
        "https://placehold.co/800x600/7c3aed/white?text=Bar"
      ]
    },
    ownerId: "owner_005",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 178,
      saves: 31,
      clickThroughs: 19,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: true,
    avgRating: 4.6,
    reviewCount: 14,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "Spice Route Indian Kitchen",
    type: "restaurant",
    status: "approved",
    location: {
      address: "34 Market Street",
      town: "East Kilbride",
      postcode: "G74 2XX",
      coordinates: { lat: 55.7650, lng: -4.1750 }
    },
    businessInfo: {
      cuisine: ["Indian", "Curry", "Asian"],
      priceRange: "££",
      description: "Authentic Indian cuisine with chef's specials. Vegetarian and vegan options available.",
      phoneNumber: "01355 678901",
      website: "https://example.com/spiceroute"
    },
    media: {
      logo: "https://placehold.co/200x200/ea580c/white?text=SR",
      photos: [
        "https://placehold.co/800x600/ea580c/white?text=Indian",
        "https://placehold.co/800x600/ea580c/white?text=Curry"
      ]
    },
    ownerId: "owner_006",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 95,
      saves: 18,
      clickThroughs: 11,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: false,
    avgRating: 4.4,
    reviewCount: 11,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "The Burger Shack",
    type: "restaurant",
    status: "approved",
    location: {
      address: "67 Commerce Street",
      town: "Lanark",
      postcode: "ML11 8XX",
      coordinates: { lat: 55.6730, lng: -3.7760 }
    },
    businessInfo: {
      cuisine: ["American", "Burgers", "Fast Food"],
      priceRange: "£",
      description: "Gourmet burgers made with locally sourced beef. Milkshakes and loaded fries.",
      phoneNumber: "01555 789012",
      website: null
    },
    media: {
      logo: "https://placehold.co/200x200/ef4444/white?text=BS",
      photos: [
        "https://placehold.co/800x600/ef4444/white?text=Burger",
        "https://placehold.co/800x600/ef4444/white?text=Fries"
      ]
    },
    ownerId: "owner_007",
    subscriptionExpiry: null,
    analytics: {
      views: 67,
      saves: 9,
      clickThroughs: 6,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: false,
    avgRating: 4.1,
    reviewCount: 7,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "New Venture Bistro",
    type: "restaurant",
    status: "pending", // FOR TESTING ADMIN APPROVAL
    location: {
      address: "23 Queen Street",
      town: "Hamilton",
      postcode: "ML3 8XX",
      coordinates: { lat: 55.7800, lng: -4.0400 }
    },
    businessInfo: {
      cuisine: ["Modern European", "Fusion"],
      priceRange: "£££",
      description: "Contemporary bistro with seasonal menu. Recently opened and awaiting approval.",
      phoneNumber: "01698 890123",
      website: "https://example.com/newventure"
    },
    media: {
      logo: "https://placehold.co/200x200/8b5cf6/white?text=NV",
      photos: [
        "https://placehold.co/800x600/8b5cf6/white?text=Bistro",
        "https://placehold.co/800x600/8b5cf6/white?text=Dish"
      ]
    },
    ownerId: "owner_008",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 0,
      saves: 0,
      clickThroughs: 0,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: false, // NOT YET APPROVED
    featured: false,
    avgRating: 0,
    reviewCount: 0,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "Sushi Express",
    type: "restaurant",
    status: "approved",
    location: {
      address: "89 Victoria Street",
      town: "East Kilbride",
      postcode: "G74 3XX",
      coordinates: { lat: 55.7660, lng: -4.1780 }
    },
    businessInfo: {
      cuisine: ["Japanese", "Sushi", "Asian"],
      priceRange: "££",
      description: "Fresh sushi and Japanese dishes. Takeaway and delivery available.",
      phoneNumber: "01355 901234",
      website: "https://example.com/sushiexpress"
    },
    media: {
      logo: "https://placehold.co/200x200/ec4899/white?text=SE",
      photos: [
        "https://placehold.co/800x600/ec4899/white?text=Sushi",
        "https://placehold.co/800x600/ec4899/white?text=Roll"
      ]
    },
    ownerId: "owner_009",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 134,
      saves: 27,
      clickThroughs: 18,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: true,
    avgRating: 4.8,
    reviewCount: 16,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    name: "The French Table",
    type: "restaurant",
    status: "approved",
    location: {
      address: "12 Castle Street",
      town: "Lanark",
      postcode: "ML11 9XX",
      coordinates: { lat: 55.6745, lng: -3.7785 }
    },
    businessInfo: {
      cuisine: ["French", "Fine Dining", "European"],
      priceRange: "£££",
      description: "Classic French cuisine in an intimate setting. Perfect for special occasions.",
      phoneNumber: "01555 012345",
      website: "https://example.com/frenchtable"
    },
    media: {
      logo: "https://placehold.co/200x200/0891b2/white?text=FT",
      photos: [
        "https://placehold.co/800x600/0891b2/white?text=French",
        "https://placehold.co/800x600/0891b2/white?text=Dining"
      ]
    },
    ownerId: "owner_010",
    subscriptionExpiry: admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
    ),
    analytics: {
      views: 78,
      saves: 14,
      clickThroughs: 9,
      lastUpdated: admin.firestore.FieldValue.serverTimestamp()
    },
    verified: true,
    featured: false,
    avgRating: 4.7,
    reviewCount: 6,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

const mockUsers = [
  {
    email: "tourist@example.com",
    displayName: "Jane Tourist",
    role: "customer",
    preferences: {
      dietaryRestrictions: ["vegetarian"],
      cuisinePreferences: ["Italian", "Scottish"],
      pricePreference: "££"
    },
    favourites: [],
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    email: "local@example.com",
    displayName: "John Local",
    role: "customer",
    preferences: {
      dietaryRestrictions: [],
      cuisinePreferences: ["British", "Chinese"],
      pricePreference: "£"
    },
    favourites: [],
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    email: "admin@tasteoflanarkshire.com",
    displayName: "Admin User",
    role: "admin",
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

const mockReviews = [
  {
    businessId: "placeholder", // Will be replaced with actual ID
    userId: "placeholder",
    userName: "Jane Tourist",
    rating: 5,
    comment: "Absolutely loved the haggis! Authentic Scottish experience.",
    helpful: 3,
    status: "approved",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  },
  {
    businessId: "placeholder",
    userId: "placeholder",
    userName: "John Local",
    rating: 4,
    comment: "Great pizza! Will definitely be back.",
    helpful: 2,
    status: "approved",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }
];

// ===== SEEDING FUNCTION =====
async function seedData() {
  try {
    console.log('🌱 Starting Firestore seeding...\n');

    // Seed users
    console.log('👤 Seeding users...');
    const userIds = [];
    for (const user of mockUsers) {
      const docRef = await db.collection('users').add(user);
      userIds.push(docRef.id);
      console.log(`  ✓ Created user: ${user.displayName} (${docRef.id})`);
    }

    // Seed businesses
    console.log('\n🏪 Seeding businesses...');
    const businessIds = [];
    for (const business of mockBusinesses) {
      const docRef = await db.collection('businesses').add(business);
      businessIds.push(docRef.id);
      console.log(`  ✓ Created business: ${business.name} (${docRef.id})`);
    }

    // Seed reviews (link to actual IDs)
    console.log('\n⭐ Seeding reviews...');
    mockReviews[0].businessId = businessIds[0]; // Highland Haggis
    mockReviews[0].userId = userIds[0]; // Jane Tourist
    mockReviews[1].businessId = businessIds[1]; // Bella Italia
    mockReviews[1].userId = userIds[1]; // John Local
    
    for (const review of mockReviews) {
      await db.collection('reviews').add(review);
      console.log(`  ✓ Created review for business ${review.businessId}`);
    }

    // Update business review counts
    await db.collection('businesses').doc(businessIds[0]).update({
      reviewCount: 1
    });
    await db.collection('businesses').doc(businessIds[1]).update({
      reviewCount: 1
    });

    console.log('\n✅ Seeding complete!');
    console.log(`\n📊 Summary:`);
    console.log(`   - ${userIds.length} users created`);
    console.log(`   - ${businessIds.length} businesses created`);
    console.log(`   - ${mockReviews.length} reviews created`);
    console.log(`\n🔗 View data: http://localhost:4000/firestore\n`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  seedData();
}

module.exports = { seedData };