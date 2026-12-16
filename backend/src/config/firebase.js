const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');
const logger = require('./logger');
const { MockFirestore, MockAuth } = require('./mockFirebase');

let initialized = false;
let isMockMode = false;

function initializeFirebase() {
  if (initialized || admin.apps.length > 0) {
    return admin;
  }

  try {
    const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    const projectId = process.env.FIREBASE_PROJECT_ID || 'scango-9cee5';
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      : undefined;

    // Option 1: Dedicated Service Account JSON file path
    if (process.env.USE_MOCK_DB === 'true' && process.env.NODE_ENV === 'test') {
      admin.initializeApp({ projectId });
      initialized = true;
      isMockMode = true;
    } else if (serviceAccountPath) {
      if (!fs.existsSync(path.resolve(serviceAccountPath))) {
        throw new Error('Configured Firebase service account file is missing for ' + projectId);
      }
      logger.info(`Initializing Firebase Admin via Service Account file: ${serviceAccountPath}`);
      const serviceAccount = require(path.resolve(serviceAccountPath));
      if (process.env.FIREBASE_PROJECT_ID && serviceAccount.project_id !== projectId) {
        throw new Error('Configured Firebase service account belongs to a different project');
      }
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
      if (process.env.NODE_ENV !== 'production' && !process.env.FIRESTORE_EMULATOR_HOST) {
        isMockMode = true;
      }
    }

    logger.info('✅ Firebase Admin SDK successfully initialized.');
    return admin;
  } catch (error) {
    logger.error(`❌ Failed to initialize Firebase Admin SDK: ${error.message}`);
    throw error;
  }
}

if (process.env.NODE_ENV === 'production' && process.env.USE_MOCK_DB === 'true') {
  throw new Error('Production requires a persistent Firebase database');
}

// Ensure initialized
initializeFirebase();

let db;
let auth;

if (!isMockMode && process.env.USE_MOCK_DB !== 'true') {
  db = admin.firestore();
  auth = admin.auth();
  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch (e) {
    // Settings can only be set once
  }
} else {
  logger.info('⚡ Using in-memory mock Firestore & Auth provider for offline / test execution.');
  db = new MockFirestore();
  auth = new MockAuth();
}

if (!isMockMode) db = require('../utils/meterFirestore')(db);

module.exports = {
  admin,
  db,
  auth,
  firestore: admin.firestore,
  isMockMode,
};
