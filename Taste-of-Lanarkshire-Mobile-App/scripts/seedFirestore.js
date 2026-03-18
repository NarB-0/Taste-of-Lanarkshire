const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();
const ts = admin.firestore.FieldValue.serverTimestamp();

const users = {
  owner_uid_001: {
    email: "owner1@test.com",
    displayName: "Mario Rossi",
    role: "business",
    favourites: [],
    createdAt: ts,
  },
  owner_uid_002: {
    email: "owner2@test.com",
    displayName: "Aisha Khan",
    role: "business",
    favourites: [],
    createdAt: ts,
  },
  customer_uid_001: {
    email: "customer1@test.com",
    displayName: "Jane Tourist",
    role: "customer",
    favourites: ["business_001", "business_003"],
    createdAt: ts,
  },
  customer_uid_002: {
    email: "customer2@test.com",
    displayName: "John Local",
    role: "customer",
    favourites: ["business_002"],
    createdAt: ts,
  },
  admin_uid_001: {
    email: "admin@tasteoflanarkshire.com",
    displayName: "Admin User",
    role: "admin",
    favourites: [],
    createdAt: ts,
  },
};

const businesses = {
  business_001: {
    ownerId: "owner_uid_001",
    name: "Lanarkshire Coffee House",
    type: "cafe",
    status: "approved",
    featured: true,
    verified: true,
    location: {
      address: "8 Quarry Street",
      town: "Hamilton",
      postcode: "ML3 7AA",
      coordinates: { lat: 55.7772, lng: -4.0378 },
    },
    businessInfo: {
      cuisine: ["Coffee", "Bakery"],
      priceRange: "££",
      description: "Specialty coffee and homemade pastries.",
      phoneNumber: "01698 111111",
      website: "https://lanarkshirecoffee.test",
      openingHours: {
        sunday: { open: "09:00", close: "16:00", closed: false },
        monday: { open: "08:00", close: "17:00", closed: false },
        tuesday: { open: "08:00", close: "17:00", closed: false },
        wednesday: { open: "08:00", close: "17:00", closed: false },
        thursday: { open: "08:00", close: "17:00", closed: false },
        friday: { open: "08:00", close: "18:00", closed: false },
        saturday: { open: "09:00", close: "18:00", closed: false },
      },
    },
    media: {
      logo: "https://placehold.co/200x200/2563eb/white?text=LC",
      photos: [
        "https://placehold.co/800x600/2563eb/white?text=Coffee+Shop",
        "https://placehold.co/800x600/2563eb/white?text=Pastries",
      ],
    },
    analytics: {
      views: 0,
      favourites: 2,
      lastUpdated: ts,
    },
    createdAt: ts,
    updatedAt: ts,
  },

  business_002: {
    ownerId: "owner_uid_001",
    name: "Burger Barn",
    type: "restaurant",
    status: "approved",
    featured: false,
    verified: true,
    location: {
      address: "30 Bothwell Road",
      town: "Hamilton",
      postcode: "ML3 0AY",
      coordinates: { lat: 55.7764, lng: -4.0369 },
    },
    businessInfo: {
      cuisine: ["Burgers", "Fast Food"],
      priceRange: "£",
      description: "Classic burgers with locally sourced beef.",
      phoneNumber: "01698 222222",
      website: "https://burgerbarn.test",
      openingHours: {
        sunday: { open: "11:00", close: "21:00", closed: false },
        monday: { open: "11:00", close: "21:00", closed: false },
        tuesday: { open: "11:00", close: "21:00", closed: false },
        wednesday: { open: "11:00", close: "21:00", closed: false },
        thursday: { open: "11:00", close: "21:00", closed: false },
        friday: { open: "11:00", close: "22:00", closed: false },
        saturday: { open: "11:00", close: "22:00", closed: false },
      },
    },
    media: {
      logo: "https://placehold.co/200x200/ef4444/white?text=BB",
      photos: [
        "https://placehold.co/800x600/ef4444/white?text=Burgers",
        "https://placehold.co/800x600/ef4444/white?text=Fries",
      ],
    },
    analytics: {
      views: 0,
      favourites: 1,
      lastUpdated: ts,
    },
    createdAt: ts,
    updatedAt: ts,
  },

  business_003: {
    ownerId: "owner_uid_002",
    name: "Spice Route",
    type: "restaurant",
    status: "approved",
    featured: true,
    verified: true,
    location: {
      address: "21 Brandon Street",
      town: "Motherwell",
      postcode: "ML1 1RB",
      coordinates: { lat: 55.7811, lng: -4.0419 },
    },
    businessInfo: {
      cuisine: ["Indian", "Curry"],
      priceRange: "££",
      description: "Indian curries and traditional tandoori dishes.",
      phoneNumber: "01698 333333",
      website: "https://spiceroute.test",
      openingHours: {
        sunday: { open: "12:00", close: "22:00", closed: false },
        monday: { open: "12:00", close: "22:00", closed: false },
        tuesday: { open: "12:00", close: "22:00", closed: false },
        wednesday: { open: "12:00", close: "22:00", closed: false },
        thursday: { open: "12:00", close: "22:00", closed: false },
        friday: { open: "12:00", close: "23:00", closed: false },
        saturday: { open: "12:00", close: "23:00", closed: false },
      },
    },
    media: {
      logo: "https://placehold.co/200x200/ea580c/white?text=SR",
      photos: [
        "https://placehold.co/800x600/ea580c/white?text=Indian+Food",
      ],
    },
    analytics: {
      views: 0,
      favourites: 1,
      lastUpdated: ts,
    },
    createdAt: ts,
    updatedAt: ts,
  },

  business_004: {
    ownerId: "owner_uid_002",
    name: "The Bakehouse",
    type: "bakery",
    status: "approved",
    featured: false,
    verified: true,
    location: {
      address: "6 Regent Way",
      town: "Hamilton",
      postcode: "ML3 7DZ",
      coordinates: { lat: 55.7776, lng: -4.0391 },
    },
    businessInfo: {
      cuisine: ["Bakery", "Desserts"],
      priceRange: "£",
      description: "Fresh bread, cakes and pastries baked daily.",
      phoneNumber: "01698 444444",
      website: "https://thebakehouse.test",
      openingHours: {
        sunday: { open: "08:00", close: "15:00", closed: false },
        monday: { open: "07:00", close: "16:00", closed: false },
        tuesday: { open: "07:00", close: "16:00", closed: false },
        wednesday: { open: "07:00", close: "16:00", closed: false },
        thursday: { open: "07:00", close: "16:00", closed: false },
        friday: { open: "07:00", close: "16:00", closed: false },
        saturday: { open: "08:00", close: "16:00", closed: false },
      },
    },
    media: {
      logo: "https://placehold.co/200x200/f59e0b/white?text=TB",
      photos: [
        "https://placehold.co/800x600/f59e0b/white?text=Bakery",
      ],
    },
    analytics: {
      views: 0,
      favourites: 0,
      lastUpdated: ts,
    },
    createdAt: ts,
    updatedAt: ts,
  },
};

const subscriptions = {
  sub_001: {
    businessId: "business_001",
    ownerId: "owner_uid_001",
    plan: "premium",
    status: "active",
    startDate: ts,
    endDate: null,
    autoRenew: true,
  },
  sub_002: {
    businessId: "business_003",
    ownerId: "owner_uid_002",
    plan: "free",
    status: "active",
    startDate: ts,
    endDate: null,
    autoRenew: false,
  },
};

async function seedCollection(collectionName, docs) {
  for (const [id, data] of Object.entries(docs)) {
    await db.collection(collectionName).doc(id).set(data);
    console.log(`✓ ${collectionName}/${id}`);
  }
}

async function seedData() {
  try {
    console.log("Starting clean Firestore seed...\n");

    await seedCollection("users", users);
    await seedCollection("businesses", businesses);
    await seedCollection("subscriptions", subscriptions);

    console.log("\nSeeding complete.");
    console.log("Collections seeded: users, businesses, subscriptions");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding data:", error);
    process.exit(1);
  }
}

if (require.main === module) {
  seedData();
}

module.exports = { seedData };