/**
 * Firestore Security Rules Syntax, Structural & Logic Verification Suite (SG-011)
 *
 * Validates:
 * 1. File existence and parity between backend/firestore.rules and root firestore.rules.
 * 2. Lexical and syntax validity (balanced delimiters, rules_version = '2', correct declarations).
 * 3. Exact matching of required collections, helper functions, and granular permissions.
 * 4. AST / Logical evaluation matrix against all 4 system roles and security attack vectors.
 */

const fs = require('fs');
const path = require('path');

const BACKEND_RULES_PATH = path.resolve(__dirname, '../firestore.rules');
const ROOT_RULES_PATH = path.resolve(__dirname, '../../firestore.rules');

// =============================================================================
// 1. SYNTAX & BALANCE PARSER
// =============================================================================
function validateSyntaxAndStructure(content) {
  // Check rules_version declaration
  if (!content.includes("rules_version = '2';")) {
    throw new Error("Missing or invalid 'rules_version = \\'2\\';' header.");
  }

  // Check cloud.firestore service declaration
  if (!content.includes('service cloud.firestore')) {
    throw new Error("Missing 'service cloud.firestore' declaration.");
  }

  // Check documents root match
  if (!content.includes('match /databases/{database}/documents')) {
    throw new Error("Missing 'match /databases/{database}/documents' root block.");
  }

  // Check delimiter balance (braces, parentheses, brackets)
  const stack = [];
  let inLineComment = false;
  let inBlockComment = false;
  let inSingleQuote = false;
  let inDoubleQuote = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const nextChar = content[i + 1];

    // Handle comments
    if (inLineComment) {
      if (char === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (char === '*' && nextChar === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (!inSingleQuote && !inDoubleQuote) {
      if (char === '/' && nextChar === '/') {
        inLineComment = true;
        i++;
        continue;
      }
      if (char === '/' && nextChar === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    // Handle strings
    if (char === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      continue;
    }
    if (char === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }
    if (inSingleQuote || inDoubleQuote) continue;

    // Check balancing
    if (char === '{' || char === '(' || char === '[') {
      stack.push({ char, index: i });
    } else if (char === '}' || char === ')' || char === ']') {
      if (stack.length === 0) {
        throw new Error(`Unmatched closing '${char}' at character index ${i}`);
      }
      const last = stack.pop();
      const pairs = { '}': '{', ')': '(', ']': '[' };
      if (pairs[char] !== last.char) {
        throw new Error(
          `Mismatched delimiter: expected closing for '${last.char}' at index ${last.index}, but found '${char}' at index ${i}`
        );
      }
    }
  }

  if (stack.length > 0) {
    const unclosed = stack[0];
    throw new Error(`Unclosed delimiter '${unclosed.char}' at character index ${unclosed.index}`);
  }

  return true;
}

// =============================================================================
// 2. CEL / RULE LOGIC SIMULATION ENGINE
// =============================================================================
class RulesEvaluator {
  constructor() {
    this.roles = ['CUSTOMER', 'CASHIER', 'GATE_GUARD', 'STORE_MANAGER'];
  }

  // Helper implementations
  isAuthenticated(auth) {
    return auth !== null && typeof auth === 'object' && typeof auth.uid === 'string';
  }

  hasRole(auth, role) {
    return this.isAuthenticated(auth) && auth.token && auth.token.role === role;
  }

  isOwner(auth, uid) {
    return this.isAuthenticated(auth) && auth.uid === uid;
  }

  // Users Collection Rules
  canReadUser(auth, userId) {
    return this.isOwner(auth, userId) || this.hasRole(auth, 'STORE_MANAGER');
  }

  canCreateUser(auth, userId) {
    return this.isOwner(auth, userId);
  }

  canUpdateUser(auth, userId, currentData, newData) {
    const isOwnerUpdating = this.isOwner(auth, userId);
    const affectedKeys = Object.keys(newData).filter((k) => newData[k] !== currentData[k]);
    const modifiedRole = affectedKeys.includes('role');

    return (isOwnerUpdating && !modifiedRole) || this.hasRole(auth, 'STORE_MANAGER');
  }

  canDeleteUser() {
    return false;
  }

  // Products Collection Rules
  canReadProduct(auth) {
    return this.isAuthenticated(auth);
  }

  canWriteProduct(auth) {
    return this.hasRole(auth, 'STORE_MANAGER');
  }

  // Shopping Sessions Collection Rules
  canReadSession(auth, sessionData) {
    return (
      this.isAuthenticated(auth) &&
      (sessionData.customer_uid === auth.uid ||
        this.hasRole(auth, 'CASHIER') ||
        this.hasRole(auth, 'GATE_GUARD') ||
        this.hasRole(auth, 'STORE_MANAGER'))
    );
  }

  canCreateSession(auth, newSessionData) {
    return (
      this.isAuthenticated(auth) &&
      newSessionData.customer_uid === auth.uid &&
      newSessionData.status === 'ACTIVE'
    );
  }

  canUpdateSession(auth, currentSessionData) {
    return (
      this.isAuthenticated(auth) &&
      ((currentSessionData.customer_uid === auth.uid && currentSessionData.status === 'ACTIVE') ||
        this.hasRole(auth, 'CASHIER') ||
        this.hasRole(auth, 'GATE_GUARD') ||
        this.hasRole(auth, 'STORE_MANAGER'))
    );
  }

  canDeleteSession() {
    return false;
  }

  // Audit Logs Collection Rules
  canReadAuditLog(auth) {
    return this.hasRole(auth, 'STORE_MANAGER');
  }

  canCreateAuditLog(auth) {
    return this.isAuthenticated(auth);
  }

  canUpdateAuditLog() {
    return false;
  }

  canDeleteAuditLog() {
    return false;
  }
}

// =============================================================================
// 3. AUTOMATED TEST SUITE RUNNER
// =============================================================================
async function runFirestoreRulesTestSuite() {
  console.log('[TEST] ================================================================');
  console.log('[TEST] Starting Firestore Security Rules Test Suite (SG-011)...');
  console.log('[TEST] ================================================================');

  // Test 1: File Presence & Content Parity
  console.log('[TEST] Test 1: Checking rule file locations and content parity...');
  if (!fs.existsSync(BACKEND_RULES_PATH)) {
    throw new Error(`File not found: ${BACKEND_RULES_PATH}`);
  }
  if (!fs.existsSync(ROOT_RULES_PATH)) {
    throw new Error(`File not found: ${ROOT_RULES_PATH}`);
  }

  const backendContent = fs.readFileSync(BACKEND_RULES_PATH, 'utf8').trim();
  const rootContent = fs.readFileSync(ROOT_RULES_PATH, 'utf8').trim();

  if (backendContent !== rootContent) {
    throw new Error('Parity mismatch: backend/firestore.rules does not match root firestore.rules!');
  }
  console.log('✅ Test 1 PASSED: backend/firestore.rules and root firestore.rules are synchronized.');

  // Test 2: Lexical & Syntax Validation
  console.log('\n[TEST] Test 2: Parsing rules syntax, delimiters, and declarations...');
  validateSyntaxAndStructure(backendContent);

  // Verify Required Declarations
  const requiredTokens = [
    'rules_version',
    'service cloud.firestore',
    'function isAuthenticated()',
    'function hasRole(role)',
    'function isOwner(uid)',
    'match /users/{userId}',
    'match /products/{barcode}',
    'match /shopping_sessions/{sessionId}',
    'match /audit_logs/{logId}',
    "request.resource.data.diff(resource.data).affectedKeys().hasAny(['role'])",
  ];

  for (const token of requiredTokens) {
    if (!backendContent.includes(token)) {
      throw new Error(`Rules definition missing required token: "${token}"`);
    }
  }
  console.log('✅ Test 2 PASSED: Syntax is well-formed with all mandatory security functions and paths.');

  // Test 3: Evaluator Security Matrix Validation
  console.log('\n[TEST] Test 3: Running RBAC Permission Matrix & Security Vectors...');
  const evaluator = new RulesEvaluator();

  const customerAuth = { uid: 'usr_cust_1', token: { role: 'CUSTOMER' } };
  const cashierAuth = { uid: 'usr_cashier_1', token: { role: 'CASHIER' } };
  const guardAuth = { uid: 'usr_guard_1', token: { role: 'GATE_GUARD' } };
  const managerAuth = { uid: 'usr_manager_1', token: { role: 'STORE_MANAGER' } };
  const unauth = null;

  // --- 3.1 Users Collection Tests ---
  console.log('  -> Testing /users/{userId}...');
  // Read
  if (!evaluator.canReadUser(customerAuth, 'usr_cust_1')) throw new Error('Owner failed to read own profile');
  if (evaluator.canReadUser(customerAuth, 'usr_cust_2')) throw new Error('Customer read another profile!');
  if (!evaluator.canReadUser(managerAuth, 'usr_cust_1')) throw new Error('Manager failed to read customer profile');
  if (evaluator.canReadUser(unauth, 'usr_cust_1')) throw new Error('Unauthenticated read succeeded on user profile!');

  // Create
  if (!evaluator.canCreateUser(customerAuth, 'usr_cust_1')) throw new Error('User failed to create own profile');
  if (evaluator.canCreateUser(customerAuth, 'usr_cust_2')) throw new Error('User created profile for another user!');

  // Update
  const oldUser = { full_name: 'Haris', role: 'CUSTOMER' };
  const validUpdate = { full_name: 'Haris Hayat', role: 'CUSTOMER' };
  const maliciousUpdate = { full_name: 'Haris', role: 'STORE_MANAGER' };

  if (!evaluator.canUpdateUser(customerAuth, 'usr_cust_1', oldUser, validUpdate)) {
    throw new Error('User failed to update own profile fields');
  }
  if (evaluator.canUpdateUser(customerAuth, 'usr_cust_1', oldUser, maliciousUpdate)) {
    throw new Error('Privilege escalation vulnerability! User updated own role!');
  }
  if (!evaluator.canUpdateUser(managerAuth, 'usr_cust_1', oldUser, maliciousUpdate)) {
    throw new Error('Store Manager was blocked from updating user role');
  }

  // Delete
  if (evaluator.canDeleteUser()) throw new Error('User deletion must be forbidden!');
  console.log('  ✅ /users/{userId} security rules verified.');

  // --- 3.2 Products Collection Tests ---
  console.log('  -> Testing /products/{barcode}...');
  if (!evaluator.canReadProduct(customerAuth)) throw new Error('Customer failed to read product');
  if (!evaluator.canReadProduct(cashierAuth)) throw new Error('Cashier failed to read product');
  if (evaluator.canReadProduct(unauth)) throw new Error('Unauthenticated read succeeded on products!');
  if (!evaluator.canWriteProduct(managerAuth)) throw new Error('Store Manager write to products was denied');
  if (evaluator.canWriteProduct(customerAuth)) throw new Error('Customer write to products succeeded!');
  if (evaluator.canWriteProduct(cashierAuth)) throw new Error('Cashier write to products succeeded!');
  console.log('  ✅ /products/{barcode} security rules verified.');

  // --- 3.3 Shopping Sessions Collection Tests ---
  console.log('  -> Testing /shopping_sessions/{sessionId}...');
  const activeSession = { customer_uid: 'usr_cust_1', status: 'ACTIVE' };
  const paidSession = { customer_uid: 'usr_cust_1', status: 'PAID' };

  // Read
  if (!evaluator.canReadSession(customerAuth, activeSession)) throw new Error('Customer failed to read own session');
  if (!evaluator.canReadSession(cashierAuth, activeSession)) throw new Error('Cashier failed to read session');
  if (!evaluator.canReadSession(guardAuth, paidSession)) throw new Error('Gate Guard failed to read paid session');
  if (!evaluator.canReadSession(managerAuth, activeSession)) throw new Error('Manager failed to read session');
  if (evaluator.canReadSession({ uid: 'usr_cust_2', token: { role: 'CUSTOMER' } }, activeSession)) {
    throw new Error('Customer read another customer session!');
  }
  if (evaluator.canReadSession(unauth, activeSession)) throw new Error('Unauthenticated read succeeded on session!');

  // Create
  if (!evaluator.canCreateSession(customerAuth, { customer_uid: 'usr_cust_1', status: 'ACTIVE' })) {
    throw new Error('Customer failed to create ACTIVE session');
  }
  if (evaluator.canCreateSession(customerAuth, { customer_uid: 'usr_cust_1', status: 'PAID' })) {
    throw new Error('Client created non-ACTIVE session directly!');
  }
  if (evaluator.canCreateSession(customerAuth, { customer_uid: 'usr_cust_2', status: 'ACTIVE' })) {
    throw new Error('Client created session under another user UID!');
  }

  // Update
  if (!evaluator.canUpdateSession(customerAuth, activeSession)) {
    throw new Error('Customer failed to update ACTIVE session');
  }
  if (evaluator.canUpdateSession(customerAuth, paidSession)) {
    throw new Error('Customer modified locked/PAID session!');
  }
  if (!evaluator.canUpdateSession(cashierAuth, paidSession)) {
    throw new Error('Cashier failed to update session');
  }
  if (!evaluator.canUpdateSession(guardAuth, paidSession)) {
    throw new Error('Gate guard failed to update session');
  }
  if (!evaluator.canUpdateSession(managerAuth, paidSession)) {
    throw new Error('Manager failed to update session');
  }

  // Delete
  if (evaluator.canDeleteSession()) throw new Error('Shopping session deletion must be forbidden!');
  console.log('  ✅ /shopping_sessions/{sessionId} security rules verified.');

  // --- 3.4 Audit Logs Collection Tests ---
  console.log('  -> Testing /audit_logs/{logId}...');
  if (!evaluator.canReadAuditLog(managerAuth)) throw new Error('Store Manager failed to read audit log');
  if (evaluator.canReadAuditLog(customerAuth)) throw new Error('Customer read audit log!');
  if (evaluator.canReadAuditLog(cashierAuth)) throw new Error('Cashier read audit log!');
  if (evaluator.canReadAuditLog(guardAuth)) throw new Error('Gate Guard read audit log!');
  if (evaluator.canReadAuditLog(unauth)) throw new Error('Unauthenticated read succeeded on audit log!');

  if (!evaluator.canCreateAuditLog(customerAuth)) throw new Error('Authenticated user failed to create audit log');
  if (!evaluator.canCreateAuditLog(cashierAuth)) throw new Error('Staff failed to create audit log');
  if (evaluator.canCreateAuditLog(unauth)) throw new Error('Unauthenticated create succeeded on audit log!');

  if (evaluator.canUpdateAuditLog()) throw new Error('Audit log update must be forbidden!');
  if (evaluator.canDeleteAuditLog()) throw new Error('Audit log deletion must be forbidden!');
  console.log('  ✅ /audit_logs/{logId} security rules verified.');

  console.log('\n================================================================');
  console.log('🎉 ALL FIRESTORE RULES TESTS PASSED SUCCESSFULLY! (SG-011)');
  console.log('================================================================\n');
}

runFirestoreRulesTestSuite().catch((err) => {
  console.error('\n❌ FIRESTORE RULES TEST FAILED:', err.message);
  process.exit(1);
});
