/**
 * Administrative CLI Script: Seed Staff Accounts & Assign Custom Claims
 * Epic: EPIC-02 (SG-008)
 *
 * Usage:
 *   node scripts/seedStaff.js
 *   npm run seed:staff
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { auth, db } = require('../src/config/firebase');
const logger = require('../src/config/logger');

const DEFAULT_STAFF_ACCOUNTS = [
  {
    uid: 'staff_cashier_01',
    email: 'cashier1@scango.pk',
    password: 'Staff@ScanGo2026!',
    full_name: 'Tariq Mahmood (Cashier)',
    phone: '03011234567',
    role: 'CASHIER',
    assigned_station: 'COUNTER-01',
  },
  {
    uid: 'staff_cashier_02',
    email: 'cashier2@scango.pk',
    password: 'Staff@ScanGo2026!',
    full_name: 'Ayesha Siddiqui (Cashier)',
    phone: '03011234568',
    role: 'CASHIER',
    assigned_station: 'COUNTER-02',
  },
  {
    uid: 'staff_guard_01',
    email: 'guard1@scango.pk',
    password: 'Staff@ScanGo2026!',
    full_name: 'Rashid Khan (Security Guard)',
    phone: '03021234567',
    role: 'GATE_GUARD',
    assigned_station: 'GATE-NORTH-01',
  },
  {
    uid: 'staff_guard_02',
    email: 'guard2@scango.pk',
    password: 'Staff@ScanGo2026!',
    full_name: 'Zubair Ahmed (Security Guard)',
    phone: '03021234568',
    role: 'GATE_GUARD',
    assigned_station: 'GATE-SOUTH-01',
  },
  {
    uid: 'staff_manager_01',
    email: 'manager@scango.pk',
    password: 'Staff@ScanGo2026!',
    full_name: 'Hafiz Anas (Store Manager)',
    phone: '03001234567',
    role: 'STORE_MANAGER',
    assigned_station: 'STORE-ISB-01',
  },
];

/**
 * Seed or update staff accounts in Firebase Auth and Firestore
 * @param {Array} staffList - List of staff account definitions
 * @returns {Promise<Array>} List of successfully provisioned staff records
 */
async function seedStaffAccounts(staffList = DEFAULT_STAFF_ACCOUNTS) {
  logger.info(`Starting staff provisioning for ${staffList.length} accounts...`);
  const results = [];

  for (const staff of staffList) {
    let uid = staff.uid;

    // 1. Check or create Firebase Auth User
    try {
      const existingUser = await auth.getUserByEmail(staff.email);
      uid = existingUser.uid;
      logger.info(`Auth record found for ${staff.email} (UID: ${uid}). Updating credentials.`);
      await auth.updateUser(uid, {
        displayName: staff.full_name,
        password: staff.password,
      });
    } catch (err) {
      if (err.code === 'auth/user-not-found' || err.message.includes('not found')) {
        logger.info(`Creating new Firebase Auth user for ${staff.email}...`);
        const newUser = await auth.createUser({
          uid: staff.uid,
          email: staff.email,
          password: staff.password,
          displayName: staff.full_name,
          emailVerified: true,
          disabled: false,
        });
        uid = newUser.uid;
      } else {
        logger.error(`Error checking auth user ${staff.email}: ${err.message}`);
        throw err;
      }
    }

    // 2. Set Custom User Claim for RBAC
    logger.info(`Assigning custom claim role='${staff.role}' to UID: ${uid}`);
    await auth.setCustomUserClaims(uid, { role: staff.role });

    // 3. Write/Update User Document in Firestore
    const userDocRef = db.collection('users').doc(uid);
    const userDoc = await userDocRef.get();
    const now = new Date().toISOString();

    const userData = {
      uid,
      full_name: staff.full_name,
      email: staff.email.toLowerCase(),
      phone: staff.phone,
      role: staff.role,
      is_active: true,
      assigned_station: staff.assigned_station,
      updated_at: now,
      created_at: userDoc.exists && userDoc.data().created_at ? userDoc.data().created_at : now,
    };

    await userDocRef.set(userData, { merge: true });
    logger.info(`✅ Provisioned staff profile in Firestore: ${staff.email} [${staff.role}]`);

    results.push(userData);
  }

  logger.info(`🎉 Successfully seeded ${results.length} staff accounts with verified RBAC claims.`);
  return results;
}

// Run immediately if executed directly from CLI
if (require.main === module) {
  seedStaffAccounts()
    .then((seeded) => {
      console.log('\n========================================');
      console.log(`✅ Staff Seeding Completed Successfully!`);
      console.log(`Total Staff Provisioned: ${seeded.length}`);
      console.log('========================================\n');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Staff Seeding Failed:', error.message);
      process.exit(1);
    });
}

module.exports = {
  DEFAULT_STAFF_ACCOUNTS,
  seedStaffAccounts,
};
