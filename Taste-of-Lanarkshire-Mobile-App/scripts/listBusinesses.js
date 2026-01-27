/**
 * Script to list all businesses in Firestore database
 * 
 * Usage:
 *   node scripts/listBusinesses.js
 * 
 * This will show:
 * - All businesses (regardless of status)
 * - Approved businesses only
 * - Businesses with/without coordinates
 */

const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function listAllBusinesses() {
  try {
    console.log('🔍 Fetching all businesses from Firestore...\n');

    // Get ALL businesses (no filter)
    const allSnapshot = await db.collection('businesses').get();
    
    console.log(`📊 Total businesses in database: ${allSnapshot.docs.length}\n`);
    console.log('='.repeat(80));
    
    // Group by status
    const byStatus = {
      approved: [],
      pending: [],
      rejected: [],
      noStatus: []
    };
    
    const withCoords = [];
    const withoutCoords = [];

    allSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      const status = data.status || 'noStatus';
      
      if (!byStatus[status]) {
        byStatus[status] = [];
      }
      byStatus[status].push({ id: doc.id, ...data });

      // Check coordinates
      const coords = data.location?.coordinates;
      if (coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
        withCoords.push({ id: doc.id, name: data.name });
      } else {
        withoutCoords.push({ id: doc.id, name: data.name, coords });
      }
    });

    // Display by status
    console.log('\n📋 BUSINESSES BY STATUS:\n');
    
    console.log(`✅ APPROVED (${byStatus.approved.length}):`);
    byStatus.approved.forEach((b, i) => {
      const coords = b.location?.coordinates;
      const coordStatus = coords ? `✓ Has coords (${coords.lat}, ${coords.lng})` : '✗ Missing coords';
      console.log(`   ${i + 1}. ${b.name} (${b.id}) - ${coordStatus}`);
    });

    if (byStatus.pending.length > 0) {
      console.log(`\n⏳ PENDING (${byStatus.pending.length}):`);
      byStatus.pending.forEach((b, i) => {
        console.log(`   ${i + 1}. ${b.name} (${b.id})`);
      });
    }

    if (byStatus.rejected.length > 0) {
      console.log(`\n❌ REJECTED (${byStatus.rejected.length}):`);
      byStatus.rejected.forEach((b, i) => {
        console.log(`   ${i + 1}. ${b.name} (${b.id})`);
      });
    }

    if (byStatus.noStatus.length > 0) {
      console.log(`\n⚠️  NO STATUS (${byStatus.noStatus.length}):`);
      byStatus.noStatus.forEach((b, i) => {
        console.log(`   ${i + 1}. ${b.name} (${b.id})`);
      });
    }

    // Display coordinate summary
    console.log('\n' + '='.repeat(80));
    console.log('\n📍 COORDINATE STATUS:\n');
    console.log(`   ✓ Businesses WITH valid coordinates: ${withCoords.length}`);
    if (withCoords.length > 0) {
      withCoords.forEach((b) => console.log(`      - ${b.name}`));
    }
    
    console.log(`\n   ✗ Businesses WITHOUT valid coordinates: ${withoutCoords.length}`);
    if (withoutCoords.length > 0) {
      withoutCoords.forEach((b) => {
        console.log(`      - ${b.name}`);
        if (b.coords) {
          console.log(`        Coordinates found but invalid:`, b.coords);
        }
      });
    }

    // Summary for map view
    console.log('\n' + '='.repeat(80));
    console.log('\n🗺️  MAP VIEW SUMMARY:\n');
    const mapReady = byStatus.approved.filter(b => {
      const coords = b.location?.coordinates;
      return coords && typeof coords.lat === 'number' && typeof coords.lng === 'number';
    });
    
    console.log(`   Businesses that will appear on map: ${mapReady.length}`);
    console.log(`   (Approved + Has valid coordinates)\n`);
    
    if (mapReady.length > 0) {
      mapReady.forEach((b, i) => {
        const coords = b.location?.coordinates;
        console.log(`   ${i + 1}. ${b.name}`);
        console.log(`      Location: ${b.location?.town || 'N/A'}`);
        console.log(`      Coords: (${coords.lat}, ${coords.lng})`);
      });
    }

    console.log('\n' + '='.repeat(80));
    console.log('\n✅ Query complete!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error listing businesses:', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  listAllBusinesses();
}

module.exports = { listAllBusinesses };

