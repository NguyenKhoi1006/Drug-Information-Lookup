// Migration Script - Import Sample Data to Firestore
// Run: node migrateSampleData.js

const admin = require('firebase-admin');
const { SAMPLE_DRUGS, SAMPLE_USER_PROFILES } = require('./SAMPLE_DATA');

// Initialize Firebase Admin
const serviceAccount = require('../serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// ==================== Import Functions ====================

async function importDrugs() {
  console.log('\n🔄 Starting drugs import...');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  const batch = db.batch();
  let count = 0;
  
  for (const drug of SAMPLE_DRUGS) {
    const docRef = db.collection('drugs').doc(drug.id);
    
    // Check if exists
    const doc = await docRef.get();
    if (doc.exists) {
      console.log(`⚠️  Drug already exists: ${drug.name} (${drug.id})`);
      console.log('   Updating with new data...');
    } else {
      console.log(`✅ Adding new drug: ${drug.name} (${drug.id})`);
    }
    
    batch.set(docRef, {
      ...drug,
      createdAt: doc.exists ? doc.data().createdAt : admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: false }); // Overwrite completely
    
    count++;
    
    // Log details
    console.log(`   - Active Ingredients: ${drug.activeIngredients?.join(', ')}`);
    console.log(`   - Interactions: ${drug.interactions?.length || 0}`);
    console.log(`   - Contraindications: ${drug.contraindicationDetails?.length || 0}`);
    console.log(`   - Allergens: ${drug.allergens?.length || 0}`);
    console.log('');
  }
  
  await batch.commit();
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`✅ Successfully imported ${count} drugs`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

async function importUserProfiles() {
  console.log('\n🔄 Starting user profiles import...');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  const batch = db.batch();
  let count = 0;
  
  for (const profile of SAMPLE_USER_PROFILES) {
    const docRef = db.collection('users').doc(profile.uid);
    
    // Check if exists
    const doc = await docRef.get();
    if (doc.exists) {
      console.log(`⚠️  User already exists: ${profile.displayName} (${profile.uid})`);
      console.log('   Updating with new data...');
    } else {
      console.log(`✅ Adding new user: ${profile.displayName} (${profile.uid})`);
    }
    
    batch.set(docRef, {
      ...profile,
      createdAt: doc.exists ? doc.data().createdAt : admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: false }); // Overwrite completely
    
    count++;
    
    // Log details
    console.log(`   - Email: ${profile.email}`);
    console.log(`   - Health Conditions: ${profile.healthConditions?.length || 0}`);
    console.log(`   - Current Medications: ${profile.currentMedications?.length || 0}`);
    console.log(`   - Allergies: ${profile.allergies?.length || 0}`);
    console.log('');
  }
  
  await batch.commit();
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`✅ Successfully imported ${count} user profiles`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

async function createIndexes() {
  console.log('\n📊 Creating Firestore indexes...');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  console.log('⚠️  Note: Composite indexes must be created manually in Firebase Console');
  console.log('   or through Firebase CLI. Here are the required indexes:\n');
  
  console.log('📁 Collection: drugs');
  console.log('   1. name (ASC)');
  console.log('   2. safetyLevel (ASC) + name (ASC)');
  console.log('   3. ageGroups (ARRAY) + name (ASC)\n');
  
  console.log('📁 Collection: users');
  console.log('   1. email (ASC)');
  console.log('   2. currentMedications.drugId (ASC)');
  console.log('   3. healthConditions.name (ASC)');
  console.log('   4. allergies.allergen (ASC)\n');
  
  console.log('📁 Collection: drug_warnings');
  console.log('   1. userId (ASC) + drugId (ASC) + analyzedAt (DESC)');
  console.log('   2. userId (ASC) + overallRiskLevel (ASC)');
  console.log('   3. expiresAt (ASC)\n');
  
  console.log('💡 To create these indexes, you can:');
  console.log('   1. Use Firebase Console: https://console.firebase.google.com');
  console.log('   2. Or use Firebase CLI: firebase deploy --only firestore:indexes');
  console.log('   3. Or they will be auto-created when you run queries that need them\n');
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

async function printTestInstructions() {
  console.log('\n🧪 TEST SCENARIOS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  console.log('1️⃣  SCENARIO 1: Người bình thường tra Paracetamol');
  console.log('   👤 User: test_user_001 (test1@example.com)');
  console.log('   💊 Drug: Paracetamol');
  console.log('   ✅ Expected: SAFE - No warnings');
  console.log('   📝 Reason: User không có vấn đề với Paracetamol\n');
  
  console.log('2️⃣  SCENARIO 2: Người suy gan tra Paracetamol');
  console.log('   👤 User: test_user_002 (test2@example.com)');
  console.log('   💊 Drug: Paracetamol');
  console.log('   🚨 Expected: CRITICAL - Allergies + Contraindications');
  console.log('   📝 Reason: Có dị ứng Paracetamol VÀ suy gan (chống chỉ định tuyệt đối)\n');
  
  console.log('3️⃣  SCENARIO 3: Người dùng Warfarin tra Ibuprofen');
  console.log('   👤 User: test_user_003 (test3@example.com)');
  console.log('   💊 Drug: Ibuprofen');
  console.log('   🚨 Expected: CRITICAL - Drug Interactions + Contraindications');
  console.log('   📝 Reason: Tương tác nghiêm trọng với Warfarin VÀ loét dạ dày\n');
  
  console.log('4️⃣  SCENARIO 4: Người viêm dạ dày tra Ibuprofen');
  console.log('   👤 User: test_user_001 (test1@example.com)');
  console.log('   💊 Drug: Ibuprofen');
  console.log('   ⚠️  Expected: DANGER - Contraindications');
  console.log('   📝 Reason: Viêm dạ dày - chống chỉ định\n');
  
  console.log('5️⃣  SCENARIO 5: Người dùng Amlodipine tra Omeprazole');
  console.log('   👤 User: test_user_001 (test1@example.com)');
  console.log('   💊 Drug: Omeprazole');
  console.log('   ✅ Expected: SAFE - No warnings');
  console.log('   📝 Reason: Omeprazole an toàn, có lợi cho viêm dạ dày\n');
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  console.log('💡 How to test:');
  console.log('   1. Go to your app');
  console.log('   2. Login with one of the test accounts');
  console.log('   3. Search for the drug mentioned in scenario');
  console.log('   4. Check if warnings match expected results\n');
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// ==================== Main Migration Function ====================

async function runMigration() {
  try {
    console.log('\n');
    console.log('╔═══════════════════════════════════════════════════════════════╗');
    console.log('║                                                               ║');
    console.log('║     PERSONALIZED DRUG WARNING SYSTEM - SAMPLE DATA IMPORT    ║');
    console.log('║                                                               ║');
    console.log('╚═══════════════════════════════════════════════════════════════╝');
    
    // Step 1: Import Drugs
    await importDrugs();
    
    // Step 2: Import User Profiles
    await importUserProfiles();
    
    // Step 3: Index Instructions
    await createIndexes();
    
    // Step 4: Test Instructions
    await printTestInstructions();
    
    console.log('╔═══════════════════════════════════════════════════════════════╗');
    console.log('║                                                               ║');
    console.log('║                    ✅ MIGRATION COMPLETED                     ║');
    console.log('║                                                               ║');
    console.log('╚═══════════════════════════════════════════════════════════════╝\n');
    
    console.log('📊 Summary:');
    console.log(`   - Drugs imported: ${SAMPLE_DRUGS.length}`);
    console.log(`   - User profiles imported: ${SAMPLE_USER_PROFILES.length}`);
    console.log(`   - Test scenarios available: 5`);
    console.log('');
    console.log('🎯 Next steps:');
    console.log('   1. Create composite indexes (see instructions above)');
    console.log('   2. Test the personalized warning system');
    console.log('   3. Check all 5 test scenarios work correctly\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// ==================== CLI Options ====================

const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Usage: node migrateSampleData.js [options]

Options:
  --drugs-only        Import only drugs collection
  --users-only        Import only user profiles
  --indexes-only      Show index creation instructions only
  --test-info         Show test scenarios only
  -h, --help          Show this help message

Examples:
  node migrateSampleData.js                 # Import everything
  node migrateSampleData.js --drugs-only    # Import only drugs
  node migrateSampleData.js --users-only    # Import only users
  node migrateSampleData.js --test-info     # Show test scenarios
  `);
  process.exit(0);
}

if (args.includes('--drugs-only')) {
  importDrugs().then(() => process.exit(0)).catch(err => {
    console.error(err);
    process.exit(1);
  });
} else if (args.includes('--users-only')) {
  importUserProfiles().then(() => process.exit(0)).catch(err => {
    console.error(err);
    process.exit(1);
  });
} else if (args.includes('--indexes-only')) {
  createIndexes().then(() => process.exit(0));
} else if (args.includes('--test-info')) {
  printTestInstructions().then(() => process.exit(0));
} else {
  // Run full migration
  runMigration();
}

// Export for use in other scripts
module.exports = {
  importDrugs,
  importUserProfiles,
  createIndexes
};