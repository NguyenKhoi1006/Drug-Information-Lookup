// fix-medication-dates.js
// Cap nhat dateAdded trong medicationHistory = ngay checkin dau tien co thuoc do
// Chay: node fix-medication-dates.js

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

async function fix() {
  console.log('🔄 Bat dau fix medication dates...\n');
  const usersSnapshot = await db.collection('users').get();

  for (const userDoc of usersSnapshot.docs) {
    const userData = userDoc.data();
    const history = userData.medicationHistory || [];
    if (history.length === 0) continue;

    // Lay tat ca dailyCheckIns cua user, sap xep tang dan theo ngay
    const checkInsSnap = await db
      .collection('users').doc(userDoc.id)
      .collection('dailyCheckIns')
      .orderBy('date', 'asc')
      .get();

    // Map: medName (lowercase) -> ngay checkin dau tien co thuoc do
    const firstCheckInDate = new Map();
    checkInsSnap.forEach(doc => {
      const d = doc.data();
      const meds = d.medications || [];
      meds.forEach((med) => {
        const name = (typeof med === 'string' ? med : med.name || '').toLowerCase().trim();
        if (name && !firstCheckInDate.has(name)) {
          firstCheckInDate.set(name, d.date); // YYYY-MM-DD
        }
      });
    });

    console.log(`\n👤 ${userDoc.id}`);
    console.log('   firstCheckInDate map:', Object.fromEntries(firstCheckInDate));

    // Cap nhat history: neu co ngay checkin dau tien thi dung do, fallback giu nguyen
    let changed = false;
    const updatedHistory = history.map(entry => {
      const key = entry.name.toLowerCase().trim();
      const firstDate = firstCheckInDate.get(key);
      if (firstDate) {
        const newDateAdded = new Date(firstDate).toISOString();
        if (entry.dateAdded.split('T')[0] !== firstDate) {
          console.log(`   ✅ ${entry.name}: ${entry.dateAdded.split('T')[0]} → ${firstDate}`);
          changed = true;
          return { ...entry, dateAdded: newDateAdded };
        }
      }
      return entry;
    });

    if (changed) {
      await db.collection('users').doc(userDoc.id).update({
        medicationHistory: updatedHistory,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      console.log(`   💾 Saved`);
    } else {
      console.log(`   ⏭️  No changes needed`);
    }
  }

  console.log('\n✅ Done!');
  process.exit(0);
}

fix().catch(err => { console.error('❌', err); process.exit(1); });