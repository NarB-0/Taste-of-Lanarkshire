/**
 * Script to remove duplicate businesses from Firestore
 * 
 * This script identifies and removes duplicate businesses based on:
 * - Same name AND same coordinates (likely duplicates from multiple seed runs)
 * 
 * Usage:
 *   node scripts/cleanupDuplicates.js
 * 
 * WARNING: This will DELETE duplicate businesses. Make sure you want to do this!
 */

const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function cleanupDuplicates() {
  try {
    console.log('Finding duplicate businesses...\n');

    // Get all businesses
    const snapshot = await db.collection('businesses').get();
    const businesses = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    console.log(`Total businesses in database: ${businesses.length}\n`);

    // Group by name + coordinates (likely duplicates)
    const businessesByKey = new Map();
    
    businesses.forEach(business => {
      const coords = business.location?.coordinates;
      if (!coords) return;
      
      const key = `${business.name}|${coords.lat}|${coords.lng}`;
      
      if (!businessesByKey.has(key)) {
        businessesByKey.set(key, []);
      }
      businessesByKey.get(key).push(business);
    });

    // Find duplicates (groups with more than 1 business)
    const duplicates = Array.from(businessesByKey.entries())
      .filter(([_, businesses]) => businesses.length > 1);

    if (duplicates.length === 0) {
      console.log('No duplicates found! All businesses are unique.\n');
      process.exit(0);
    }

    console.log(`Found ${duplicates.length} groups of duplicate businesses:\n`);

    let totalToDelete = 0;
    const toDelete = [];

    duplicates.forEach(([key, businesses], index) => {
      // Keep the first one (oldest by ID or creation date), delete the rest
      const sorted = businesses.sort((a, b) => {
        // Sort by creation date if available, otherwise by ID
        if (a.createdAt && b.createdAt) {
          return a.createdAt.toMillis() - b.createdAt.toMillis();
        }
        return a.id.localeCompare(b.id);
      });

      const keep = sorted[0];
      const deleteList = sorted.slice(1);

      console.log(`${index + 1}. "${keep.name}" at (${keep.location.coordinates.lat}, ${keep.location.coordinates.lng})`);
      console.log(`   Keeping: ${keep.id} (created: ${keep.createdAt?.toDate?.() || 'unknown'})`);
      console.log(`   Deleting ${deleteList.length} duplicates:`);
      deleteList.forEach(b => {
        console.log(`      - ${b.id}`);
        toDelete.push(b.id);
      });
      console.log('');

      totalToDelete += deleteList.length;
    });

    console.log(`\nSummary:`);
    console.log(`   Total businesses: ${businesses.length}`);
    console.log(`   Unique businesses: ${businesses.length - totalToDelete}`);
    console.log(`   Duplicates to delete: ${totalToDelete}`);
    console.log(`\nWARNING: This will DELETE ${totalToDelete} duplicate businesses.`);
    console.log(`\nTo proceed, uncomment the deletion code at the bottom of this script.`);
    console.log(`Or run with --dry-run flag to see what would be deleted.\n`);

    // Uncomment below to actually delete duplicates
    /*
    console.log('\nDeleting duplicates...\n');
    
    for (const id of toDelete) {
      await db.collection('businesses').doc(id).delete();
      console.log(`   Deleted ${id}`);
    }

    console.log(`\nCleanup complete! Deleted ${totalToDelete} duplicate businesses.`);
    console.log(`   Remaining unique businesses: ${businesses.length - totalToDelete}\n`);
    */

    process.exit(0);
  } catch (error) {
    console.error('Error cleaning up duplicates:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  cleanupDuplicates();
}

module.exports = { cleanupDuplicates };

