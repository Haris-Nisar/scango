/**
 * Staff User Seeding & Role Assignment Integration Test (SG-008)
 */

const { seedStaffAccounts, DEFAULT_STAFF_ACCOUNTS } = require('../scripts/seedStaff');
const { auth, db } = require('../src/config/firebase');

async function runSeedStaffTests() {
  console.log('[TEST] Starting Staff User Seeding Test (SG-008)...');

  try {
    // 1. Execute Seeding
    console.log('[TEST] Step 1: Executing seedStaffAccounts()...');
    const seeded = await seedStaffAccounts();

    if (!Array.isArray(seeded) || seeded.length !== DEFAULT_STAFF_ACCOUNTS.length) {
      throw new Error(`Expected ${DEFAULT_STAFF_ACCOUNTS.length} seeded accounts but received ${seeded?.length}`);
    }
    console.log(`✅ Step 1 PASSED: Successfully seeded ${seeded.length} staff records.`);

    // 2. Verify Firestore persistence for Cashier, Guard, and Manager
    console.log('[TEST] Step 2: Verifying Firestore /users/{uid} documents...');
    const cashierDoc = await db.collection('users').doc('staff_cashier_01').get();
    if (!cashierDoc.exists || cashierDoc.data().role !== 'CASHIER') {
      throw new Error('Cashier document missing or invalid role in Firestore');
    }
    console.log('✅ Cashier profile verified in Firestore (Role: CASHIER)');

    const guardDoc = await db.collection('users').doc('staff_guard_01').get();
    if (!guardDoc.exists || guardDoc.data().role !== 'GATE_GUARD') {
      throw new Error('Gate Guard document missing or invalid role in Firestore');
    }
    console.log('✅ Gate Guard profile verified in Firestore (Role: GATE_GUARD)');

    const managerDoc = await db.collection('users').doc('staff_manager_01').get();
    if (!managerDoc.exists || managerDoc.data().role !== 'STORE_MANAGER') {
      throw new Error('Store Manager document missing or invalid role in Firestore');
    }
    console.log('✅ Store Manager profile verified in Firestore (Role: STORE_MANAGER)');

    // 3. Verify Firebase Auth Custom Claims
    console.log('[TEST] Step 3: Verifying Auth Custom Claims...');
    const cashierAuth = await auth.getUser('staff_cashier_01');
    if (cashierAuth.customClaims?.role !== 'CASHIER') {
      throw new Error(`Expected CASHIER claim on cashier user but got ${cashierAuth.customClaims?.role}`);
    }

    const guardAuth = await auth.getUser('staff_guard_01');
    if (guardAuth.customClaims?.role !== 'GATE_GUARD') {
      throw new Error(`Expected GATE_GUARD claim on guard user but got ${guardAuth.customClaims?.role}`);
    }

    const managerAuth = await auth.getUser('staff_manager_01');
    if (managerAuth.customClaims?.role !== 'STORE_MANAGER') {
      throw new Error(`Expected STORE_MANAGER claim on manager user but got ${managerAuth.customClaims?.role}`);
    }
    console.log('✅ Step 3 PASSED: Custom user claims verified for all roles (CASHIER, GATE_GUARD, STORE_MANAGER)');

    // 4. Test Idempotency (Re-run seeding)
    console.log('[TEST] Step 4: Testing idempotency (re-running seedStaffAccounts)...');
    const reSeeded = await seedStaffAccounts();
    if (reSeeded.length !== DEFAULT_STAFF_ACCOUNTS.length) {
      throw new Error('Idempotent re-seed returned unexpected record count');
    }
    console.log('✅ Step 4 PASSED: Re-running seeding completed cleanly without duplicate errors.');

    console.log('\n🎉 ALL STAFF SEEDING TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ STAFF SEEDING TEST FAILED:', error.message);
    process.exit(1);
  }
}

runSeedStaffTests();
