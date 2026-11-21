const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');
const logger = require('./logger');

let initialized = false;

function initializeFirebase() {
  if (initialized || admin.apps.length > 0) {
    return admin;
  }

  try {
    const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    const projectId = process.env.FIREBASE_PROJECT_ID || 'scango-fyp-prod';
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      : undefined;

    // Option 1: Dedicated Service Account JSON file path
    if (serviceAccountPath && fs.existsSync(path.resolve(serviceAccountPath))) {
      logger.info(`Initializing Firebase Admin via Service Account file: ${serviceAccountPath}`);
      const serviceAccount = require(path.resolve(serviceAccountPath));
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id || projectId,
      });
      initialized = true;
    }
    // Option 2: Environment variable credentials (clientEmail & privateKey)
    else if (clientEmail && privateKey) {
      logger.info(`Initializing Firebase Admin via inline environment credentials for project: ${projectId}`);
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        projectId,
      });
      initialized = true;
    }
    // Option 3: Local Emulator / Application Default Credentials / Project ID fallback
    else {
      logger.warn(
        `No dedicated Service Account credentials detected. Initializing Firebase Admin with projectId: '${projectId}'. ` +
        `Ensure FIRESTORE_EMULATOR_HOST or Application Default Credentials (ADC) are configured for cloud persistence.`
      );
      admin.initializeApp({
        projectId,
      });
      initialized = true;
    }

    logger.info('✅ Firebase Admin SDK successfully initialized.');
    return admin;
  } catch (error) {
    logger.error(`❌ Failed to initialize Firebase Admin SDK: ${error.message}`);
    throw error;
  }
}

// Ensure initialized
initializeFirebase();

const db = admin.firestore();
const auth = admin.auth();

// Configure Firestore settings if needed
try {
  db.settings({ ignoreUndefinedProperties: true });
} catch (e) {
  // Settings can only be set once
}

module.exports = {
  admin,
  db,
  auth,
  firestore: admin.firestore,
};
