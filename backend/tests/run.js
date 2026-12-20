const { spawnSync } = require('node:child_process');
const path = require('node:path');

const suites = [
  'health.test.js',
  'secrets.test.js',
  'cors.test.js',
  'firebase.test.js',
  'auth.test.js',
  'passwordRecovery.test.js',
  'seedStaff.test.js',
  'authMiddleware.test.js',
  'roleMiddleware.test.js',
  'firestoreRules.test.js',
  'seedProducts.test.js',
  'product.test.js',
  'productSearch.test.js',
  'barcode.test.js',
  'sessionStart.test.js',
  'sessionLifecycle.test.js',
  'sessionCart.test.js',
  'sessionCartUpdate.test.js',
  'checkoutValidate.test.js',
  'payment.test.js',
  'sandboxPayment.test.js',
  'paymentMode.test.js',
  'staffExtras.test.js',
  'stationDelete.test.js',
  'productImage.test.js',
  'managerPeriod.test.js',
  'paymentSandboxMethods.test.js',
  'cashOtp.test.js',
  'cashierVerify.test.js',
  'cashSupersedesWallet.test.js',
  'stockDecrement.test.js',
  'counterTransactions.test.js',
  'receiptSigning.test.js',
  'gateVerify.test.js',
  'gateStats.test.js',
  'managerMetrics.test.js',
  'dashboardQuota.test.js',
  'cacheUsage.test.js',
  'staffPanels.test.js',
  'auditLogging.test.js',
  'anomalyDetection.test.js',
  'e2eIntegration.test.js',
  'loadTestSimulation.test.js',
];

const selected = process.argv.includes('--load') ? ['loadTestSimulation.test.js'] : suites;
const env = { ...process.env, NODE_ENV: 'test', USE_MOCK_DB: 'true' };
for (const suite of selected) {
  const result = spawnSync(process.execPath, [path.join(__dirname, suite)], { env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
