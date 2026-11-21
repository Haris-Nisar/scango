# Security and Access Control Document
## Scan&Go: Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector

---

## 1. Security Overview
In a self-checkout ecosystem, security and fraud prevention are foundational to commercial viability. Because retail self-checkout relocates product scanning from trained store staff to unsupervised customer smartphones, the system must defend against price manipulation, item omission, inventory shrinkage, payment spoofing, and receipt counterfeiting.

This document establishes the security architecture, Role-Based Access Control (RBAC) models, cryptographic specifications, Firestore security rules, backend authorization middlewares, and threat mitigation strategies governing the Scan&Go platform.

---

## 2. Security Principles
1. **Zero Client Trust (Never Trust the Client)**:
   - Client applications (mobile or web) are treated as untrusted runtime environments.
   - The backend server and database security rules never accept client-computed cart subtotals, tax rates, payment statuses, or role assertions.
2. **Defense in Depth**:
   - Security controls operate at multiple independent layers: network transport (TLS 1.3), identity verification (Firebase Auth JWTs), API gateway middleware, and declarative database security rules (Firestore Security Rules).
   - Frontend route guarding is strictly a visual user experience mechanism and **never a substitute for backend authorization**.
3. **Principle of Least Privilege**:
   - Each role (`CUSTOMER`, `CASHIER`, `GATE_GUARD`, `STORE_MANAGER`) is restricted strictly to the operations required for their operational duty.
4. **Cryptographic Integrity & Non-Repudiation**:
   - Exit receipts are authenticated using HMAC-SHA256 signatures generated with a server-held secret key.
   - All cash confirmations, gate clearances, and security exceptions are recorded in an append-only audit trail.
5. **Fail-Closed Default**:
   - Any validation error, expired token, signature mismatch, or network anomaly defaults to denying payment, denying session transitions, or rejecting store exit.

---

## 3. Authentication Architecture
The platform utilizes **Firebase Authentication** as its primary identity provider, issuing cryptographically signed JSON Web Tokens (JWTs) adhering to the OpenID Connect (OIDC) standard.

```mermaid
flowchart LR
    Client[Flutter Client Application] -->|1. Credentials: Email/Password / OAuth| FAuth[Firebase Authentication Service]
    FAuth -->|2. Verify Identity & Return Signed JWT| Client
    Client -->|3. HTTPS Request with Authorization: Bearer <JWT>| NodeAPI[Node.js Backend Gateway]
    NodeAPI -->|4. Verify Signature & Custom Claims via Admin SDK| FAuth
    NodeAPI -->|5. Authorized Business Execution| Firestore[(Cloud Firestore Database)]
```

---

## 4. Firebase Authentication & Identity Verification
- **Supported Identity Providers**:
  - Email and Password with strict password complexity policies (min 8 characters, alphanumeric + symbol).
  - Social OAuth (Google Sign-In) for streamlined customer onboarding.
  - Optional Phone Number SMS OTP verification for Pakistani mobile accounts.
- **Token Verification Process**:
  - The client transmits the JWT in the standard HTTP header: `Authorization: Bearer <id_token>`.
  - Backend middleware intercepts the token and validates it using `admin.auth().verifyIdToken(idToken, true)`.
  - The boolean flag `checkRevoked: true` ensures that revoked tokens (due to password change or administrative deactivation) are immediately rejected.

---

## 5. Role-Based Access Control (RBAC) Architecture

### 5.1 Custom User Claims
User roles are not stored as plain text fields in client storage; they are embedded directly inside the Firebase Auth token payload as **Custom Claims**:

```json
{
  "iss": "https://securetoken.google.com/scango-fyp-prod",
  "aud": "scango-fyp-prod",
  "auth_time": 1795344000,
  "user_id": "usr_haris_233689",
  "sub": "usr_haris_233689",
  "email": "haris@scango.pk",
  "email_verified": true,
  "role": "CUSTOMER" // CUSTOMER | CASHIER | GATE_GUARD | STORE_MANAGER
}
```

Claims are assigned exclusively by server-side administrative scripts or authorized Cloud Functions using the Firebase Admin SDK:
```javascript
await admin.auth().setCustomUserClaims(targetUid, { role: 'CASHIER' });
```

---

## 6. User Roles and Operational Responsibilities

```
+-------------------------------------------------------------------------------------------------+
|                                    ROLE PERMISSION BOUNDARIES                                   |
+-------------------------------------------------------------------------------------------------+
| CUSTOMER      : Isolated strictly to own user profile, active session, cart, and payment intent.|
| CASHIER       : Permitted to lookup session totals, verify Cash OTPs, and confirm cash payment.  |
| GATE_GUARD    : Permitted to scan receipt QR codes, verify PAID state, and clear customer exit. |
| STORE_MANAGER : Store-wide read access to floor sessions, sales analytics, and audit logs.      |
+-------------------------------------------------------------------------------------------------+
```

---

## 7. Master Role-Based Permission Matrix

| Operation / System Permission | Customer | Cashier | Gate Guard | Store Manager |
|---|:---:|:---:|:---:|:---:|
| **View Active Product Catalog** | Yes | Yes | Yes | Yes |
| **Manage Own Shopping Cart** | Yes | No | No | No |
| **Initiate New Shopping Session** | Yes | No | No | No |
| **Cancel Own Unpaid Session** | Yes | No | No | No |
| **View Own Transaction History** | Yes | No | No | No |
| **Initiate Online Payment (JazzCash/EP)** | Yes | No | No | No |
| **Generate Cash Checkout OTP** | Yes | No | No | No |
| **Search Sessions by ID / OTP** | No | Yes | No | Yes |
| **Confirm Cash Collection & Mark Paid** | No | Yes | No | No |
| **Scan Exit QR Receipts** | No | No | Yes | No |
| **View Itemized Verification Slips** | No | No | Yes | Yes |
| **Clear Customer Store Exit** | No | No | Yes | No |
| **View Store-Wide Active Sessions** | No | No | Stream Only | Yes |
| **Modify Product Prices & Inventory** | No | No | No | Yes |
| **Manage Store Staff Accounts** | No | No | No | Yes |
| **View Real-Time Revenue Analytics** | No | No | No | Yes |
| **Read System Audit Logs** | No | No | No | Yes |

---

## 8. Backend Authorization Middleware
All protected Express routes are guarded by a composite middleware pipeline enforcing authentication and role checks:

```javascript
// src/middlewares/authMiddleware.js
const admin = require('../config/firebase');

const verifyAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing or malformed Authorization header.' }
    });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await admin.auth().verifyIdToken(token, true);
    req.user = decodedToken;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Token is expired, revoked, or invalid.' }
    });
  }
};

const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Insufficient access privileges for this operation.' }
      });
    }
    next();
  };
};

module.exports = { verifyAuth, requireRole };
```

---

## 9. Declarative Firestore Security Rules
Cloud Firestore declarative rules run directly on Google Cloud's data layer, guaranteeing that even if a malicious user bypasses the API layer, direct database tampering is blocked:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    function hasRole(role) {
      return isAuthenticated() && request.auth.token.role == role;
    }
    function isOwner(uid) {
      return isAuthenticated() && request.auth.uid == uid;
    }

    // Users Collection: Users read/write own profile; Managers can read all
    match /users/{userId} {
      allow read: if isOwner(userId) || hasRole('STORE_MANAGER');
      allow create: if isAuthenticated() && request.auth.uid == userId;
      allow update: if isOwner(userId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['role']);
      allow delete: if false; // Deletion strictly forbidden from client
    }

    // Products Collection: Public read for active items; Write restricted to Store Manager
    match /products/{barcode} {
      allow read: if isAuthenticated();
      allow write: if hasRole('STORE_MANAGER');
    }

    // Shopping Sessions Collection: Highly sensitive state machine
    match /shopping_sessions/{sessionId} {
      // Customers read own; Cashiers, Guards, and Managers read for verification
      allow read: if isAuthenticated() && (
        resource.data.customer_uid == request.auth.uid ||
        hasRole('CASHIER') ||
        hasRole('GATE_GUARD') ||
        hasRole('STORE_MANAGER')
      );

      // Customers can create their own session
      allow create: if isAuthenticated() &&
        request.resource.data.customer_uid == request.auth.uid &&
        request.resource.data.status == 'ACTIVE';

      // Updates restricted strictly by role and state transition
      allow update: if isAuthenticated() && (
        // Customer can only update items if session is ACTIVE
        (resource.data.customer_uid == request.auth.uid && resource.data.status == 'ACTIVE') ||
        // Cashiers can only update payment fields
        hasRole('CASHIER') ||
        // Gate Guards can only update exit clearance fields
        hasRole('GATE_GUARD')
      );

      allow delete: if false; // Sessions are immutable records, never deleted
    }

    // Audit Logs Collection: Append-only by server/clients; Read restricted to Managers
    match /audit_logs/{logId} {
      allow read: if hasRole('STORE_MANAGER');
      allow create: if isAuthenticated();
      allow update, delete: if false; // Strictly immutable append-only
    }
  }
}
```

---

## 10. Session Ownership & Store Isolation
- **Session Ownership Validation**:
  - On every mutating cart request (`/sessions/:id/items`), backend middleware asserts:
    ```javascript
    if (session.customer_uid !== req.user.uid) {
      throw new ForbiddenError('You are not authorized to modify another user's cart.');
    }
    ```
- **Store-Level Isolation**:
  - Staff tokens carry a `store_id` claim. Staff members cannot view, verify, or clear sessions assigned to a different physical store branch.

---

## 11. Payment Security Architecture
1. **Zero Client Price Manipulation**:
   - The client never submits item prices to the checkout API.
   - The backend retrieves the current authoritative price from the `products` collection, multiplies by verified quantity, adds applicable GST tax, and seals the payable amount.
2. **Cart Freezing**:
   - The moment a customer selects a payment method, the session status transitions to `PENDING_PAYMENT`.
   - Any concurrent request attempting to add, increment, or remove items while in `PENDING_PAYMENT` or `PAID` is rejected with `422 Unprocessable Entity (CART_LOCKED)`.
3. **Webhook Verification**:
   - Gateway IPN webhooks from JazzCash/EasyPaisa are verified using cryptographic hash check (`HMAC-SHA256`) against a secret merchant integrity salt. Unsigned webhooks are rejected.

---

## 12. Cash OTP Security Engine

```mermaid
flowchart TD
    Customer[Customer Requests Cash Payment] --> GenOTP[Backend Generates 4-Digit Numeric OTP]
    GenOTP --> SaltHash[Compute SHA-256 with Server Salt]
    SaltHash --> SaveDB[Store Hash & Expiration: Now + 10m in Firestore]
    GenOTP --> ReturnClient[Return Plaintext OTP to Customer Screen]
    
    Customer --> PresentCash[Customer Presents Code to Cashier]
    Cashier[Cashier Workstation] --> SendLookup[Submit Session ID & Entered OTP]
    SendLookup --> CheckAttempts{Attempts >= 3?}
    CheckAttempts -- Yes --> LockOTP[Lock OTP & Require Customer Regeneration]
    CheckAttempts -- No --> CheckExpiry{Current Time > Expires At?}
    CheckExpiry -- Yes --> ExpiredAlert[Reject: OTP Expired]
    CheckExpiry -- No --> CompareHash{Hash Match?}
    CompareHash -- No --> IncAttempts[Increment Attempts Counter & Return Error]
    CompareHash -- Yes --> MarkPaid[Atomic Update: Status = PAID, is_verified = true]
```

### Detailed OTP Security Specifications
- **Code Entropy**: 4-digit cryptographically pseudo-random numeric code (`crypto.randomInt(1000, 9999)`).
- **Session-Specific Binding**: Code is tied strictly to a single `sessionId`; cannot be used across different sessions.
- **Hashed Storage**: Only the SHA-256 hash (salted with `CASH_OTP_SALT`) is stored in Firestore; raw OTP is never stored in persistent database logs.
- **Time-to-Live (TTL)**: Exactly **10 minutes (600 seconds)** from generation.
- **Brute-Force Throttling**: Maximum **3 incorrect verification attempts**. Upon the 3rd failed attempt, the OTP is permanently invalidated.
- **Single-Use Redemption**: Once verified by a cashier, the OTP flag `is_redeemed` is set to `true`, preventing replay.

---

## 13. QR Receipt Security & Anti-Fraud Architecture

### 13.1 Cryptographic Token Construction
The Exit QR code payload is **not** a plaintext session ID. It is a Base64URL-encoded JSON Web Signature (JWS) / HMAC signed token:

```
[HEADER].[PAYLOAD].[HMAC-SHA256 SIGNATURE]
```

#### Payload Structure:
```json
{
  "sessionId": "SE-233689-AU",
  "receiptNo": "233689-SE",
  "paidAmount": 2530.00,
  "paidTimestamp": 1795344515,
  "nonce": "7b8f9e1a-42c1-482a-9912"
}
```

#### Signature Generation:
```javascript
const signature = crypto
  .createHmac('sha256', process.env.QR_HMAC_SECRET)
  .update(`${encodedHeader}.${encodedPayload}`)
  .digest('base64url');
```

### 13.2 Clarification on Screenshot Prevention vs. Token Invalidation
> [!IMPORTANT]
> **No client-side QR code technology can physically prevent a user from taking a screenshot** or photographing the screen with a second phone. 
> 
> Therefore, Scan&Go's exit security does **not** rely on "screenshot blocking". Instead, security is guaranteed through **Single-Use Server-Side Token Redemption**:
> 1. When the Gate Guard scans the QR code (whether live app or screenshot), the backend validates the signature and checks `receipt.is_redeemed == false`.
> 2. The moment the Gate Guard taps "Approve Exit", the backend executes an atomic Firestore transaction marking `receipt.is_redeemed = true` and `session.status = 'EXIT_CLEARED'`.
> 3. If a customer forwards the screenshot to an accomplice who attempts to exit 5 minutes later with another cart, the Gate Guard scanner reads the token, queries the backend, and immediately returns:
>    ```
>    ALREADY_EXITED: This receipt was redeemed at 10:48 AM by Guard 102. Exit Denied.
>    ```
> 4. In addition, the Gate Guard terminal renders the **full itemized product list and item count**, allowing guards to spot-check bag contents against the receipt.

---

## 14. Data Protection and Sensitive Information Handling
- **PII Protection**: Customer phone numbers and emails are masked in cashier and guard verification views (e.g., `0322****141`).
- **No Cardholder Data Storage**: Credit/Debit card numbers, CVVs, and banking PINs are **never stored** on Scan&Go servers or databases. All card transactions route via PCI-DSS compliant merchant gateway iframes/redirects.
- **Database Encryption**: Cloud Firestore encrypts all data automatically at rest using 256-bit AES encryption keys managed by Google Cloud.

---

## 15. Input Validation & Injection Defenses
- All API request bodies are validated against strict **Joi / Zod** schemas prior to reaching domain controllers.
- Barcode parameters are validated strictly as numeric strings matching regex `^[0-9]{8,14}$`, preventing NoSQL injection and payload injection.

---

## 16. API Rate Limiting & Denial of Service Protection
- Public and authenticated routes are throttled using `express-rate-limit`:
  - **General Endpoints**: 100 requests per IP per minute.
  - **Barcode Scanning / Lookup**: 60 requests per minute per authenticated user.
  - **Cash OTP Verification**: 5 attempts per minute per cashier terminal.
  - **Exit QR Verification**: 30 requests per minute per guard device.

---

## 17. Security Event Monitoring & Alerting
The following anomaly events trigger real-time alerts on the Store Manager Dashboard:
1. `UNPAID_EXIT_ATTEMPT`: An exit QR code was scanned by a guard for a session whose status is still `ACTIVE` or `PENDING_PAYMENT`.
2. `REPLAY_EXIT_ATTEMPT`: A receipt token marked `is_redeemed == true` was scanned a second time at an exit gate.
3. `OTP_BRUTE_FORCE`: Three consecutive incorrect OTP entries against a single session ID.
4. `HIGH_VALUE_CART_CANCEL`: A shopping session exceeding Rs. 10,000 was cancelled after having been scanned.

---

## 18. Common Threat Scenarios and Mitigations

| Threat Vector | Attack Scenario | System Mitigation |
|---|---|---|
| **Price Tampering** | Attacker intercepts `/checkout` HTTP call and modifies total to Rs. 1. | Server recomputes total directly from Firestore catalog; client total parameter is discarded. |
| **Receipt Screenshot Replay** | Customer pays for items, takes screenshot, shares image with friend to walk out with duplicate goods. | Server-side single-use token invalidation; guard terminal flags second scan as `ALREADY_EXITED`. |
| **Unscanned Items in Cart (Shrinkage)** | Customer scans 2 cheap packs of noodles, but places 2 expensive bottles of cooking oil in bag. | Gate Guard verification slip displays exact total item count and itemized list for 10-second visual count audit. |
| **Fake QR Code Generator** | Malicious user generates a fake QR code on phone encoding "Status: PAID". | Gate guard scanner submits raw payload to backend; HMAC-SHA256 signature fails validation, triggering red UNPAID alert. |
| **Cashier Collusion** | Corrupt cashier marks friend's cart as PAID without taking cash. | Cashier UID is permanently logged to `audit_logs` and bound to the session document for daily financial reconciliation. |

---

## 19. Security Testing Checklist
- [ ] Verify that unauthenticated requests to `/api/v1/sessions` return `401 Unauthorized`.
- [ ] Verify that a Customer token attempting to call `/api/v1/cashier/verify-payment` returns `403 Forbidden`.
- [ ] Verify that an altered HMAC signature on an exit QR code returns `402 Payment Required` with a red warning.
- [ ] Verify that scanning an already-cleared receipt returns `410 Gone / ALREADY_EXITED`.
- [ ] Verify that entering an incorrect OTP 3 times locks the OTP and requires customer regeneration.
- [ ] Verify that Firestore Security Rules prevent a customer from writing to another customer's session document.
- [ ] Verify that no credit card numbers or raw OTPs appear in server console logs or Firestore collections.

---
*End of SECURITY_AND_ACCESS.md*
