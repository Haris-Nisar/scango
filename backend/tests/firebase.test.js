/**
 * Firebase Admin SDK & Cloud Firestore Initialization Test
 */

const { admin, db, auth, firestore } = require('../src/config/firebase');

async function testFirebase() {
  console.log('[TEST] Starting Firebase Admin SDK Initialization Test...');

  try {
    // 1. Check admin app initialized
    if (!admin || !admin.apps || admin.apps.length === 0) {
      throw new Error('Firebase Admin app failed to initialize');
    }
    const app = admin.app();
    console.log(`✅ App Initialized: Name="${app.name}", ProjectId="${app.options.projectId}"`);

    // 2. Check Firestore instance
    if (!db || typeof db.collection !== 'function') {
      throw new Error('Cloud Firestore instance (db) is missing or invalid');
    }
    console.log('✅ Cloud Firestore (db) instance verified with collection() method');

    // 3. Check Firebase Auth instance
    if (!auth || typeof auth.verifyIdToken !== 'function' || typeof auth.getUser !== 'function') {
      throw new Error('Firebase Auth instance (auth) is missing or invalid');
    }
    console.log('✅ Firebase Auth (auth) instance verified with verifyIdToken() and getUser() methods');

    // 4. Check Firestore FieldValues & Timestamps
    if (!firestore || typeof firestore.FieldValue !== 'function' || typeof firestore.Timestamp !== 'function') {
      throw new Error('Firestore FieldValue or Timestamp missing on export');
    }
    console.log('✅ Firestore FieldValues & Timestamps verified');

    console.log('\n🎉 ALL FIREBASE INITIALIZATION TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ FIREBASE TEST FAILED:', error.message);
    process.exit(1);
  }
}

testFirebase();
