# Technical Architecture Document
## Scan&Go: Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector

---

## 1. Architecture Overview
The Scan&Go system is architected as a **Three-Tier Distributed Client-Server System with Real-Time Cloud Synchronization**. It decouples the Presentation Tier (Flutter mobile and staff interfaces), Application Logic Tier (Node.js/Express REST API Gateway), and Cloud Data & Identity Tier (Google Cloud Firestore and Firebase Authentication).

The architecture is specifically engineered to address the operational realities of Pakistan's retail sector:
- Low-latency barcode scanning on commodity mid-range smartphones.
- Real-time cart state synchronization across customer and staff interfaces.
- Resilient hybrid checkout supporting domestic digital wallets (JazzCash, EasyPaisa) and cashier-assisted cash transactions.
- Cryptographically verifiable single-use exit receipts that prevent inventory shrinkage.

---

## 2. Architecture Principles
1. **Decoupled Three-Tier Separation**: Strict boundaries between user presentation, business rules orchestration, and persistent storage.
2. **Server-Side Price Authority**: No client application possesses authority over product pricing, tax calculations, or total payable amounts. All financial math is validated and sealed server-side.
3. **Stateless RESTful Services**: The backend API services remain completely stateless, relying on signed JSON Web Tokens (JWTs) issued by Firebase Authentication for session identification.
4. **Reactive Real-Time State Sync**: In-store operational events (cashier payment confirmation, cart updates, exit clearance) propagate via real-time WebSocket/Firestore listeners without continuous HTTP polling.
5. **Cryptographic Single-Use Verification**: Exit tokens are cryptographically signed and immediately invalidated upon redemption to guarantee zero token replay.
6. **Graceful Network Degradation**: The customer application maintains local basket cache resilience to withstand intermittent in-store Wi-Fi disruptions.

---

## 3. Three-Tier Distributed Client-Server Architecture

```
+--------------------------------------------------------------------------------------------------+
|                                    TIER 1: PRESENTATION TIER                                     |
|  [Customer Mobile App]     [Cashier Workstation]     [Gate Guard Terminal]     [Manager Admin]   |
|      (Flutter/Dart)            (Flutter/Web)             (Flutter/Tablet)         (Web Dashboard)|
+--------------------------------------------------------------------------------------------------+
                                        |                   ^
                        HTTPS REST APIs |                   | Real-Time Cloud Listeners
                                        v                   |
+--------------------------------------------------------------------------------------------------+
|                                 TIER 2: APPLICATION LOGIC TIER                                    |
|                             [Node.js + Express.js API Gateway]                                    |
|   - Session Engine          - Cash OTP Generator     - Payment Router      - QR HMAC Signer      |
|   - Product Validator       - Tax & Cart Service     - Audit Logger        - RBAC Middleware     |
+--------------------------------------------------------------------------------------------------+
                                        |                   |
                        Firebase Admin  |                   | Payment Webhooks
                                        v                   v
+--------------------------------------------------------------------------------------------------+
|                                      TIER 3: CLOUD DATA TIER                                     |
|              [Firebase Authentication]              [Google Cloud Firestore]                     |
|           (User Identity & Custom Claims)          (Real-Time NoSQL Database)                    |
|                                                     - users       - shopping_sessions            |
|                                                     - products    - audit_logs                   |
+--------------------------------------------------------------------------------------------------+
```

---

## 4. Technology Stack and Justification

| Layer / Component | Technology Selected | Version / Library | Justification & Architectural Role |
|---|---|---|---|
| **Mobile Frontend** | Flutter & Dart | Flutter 3.x / Dart 3.x | High-performance, cross-platform compilation (Android/iOS), 60 FPS hardware-accelerated UI rendering, rich hardware camera API support. |
| **Barcode Engine** | `mobile_scanner` | ^5.2.0 | Hardware-accelerated camera barcode detection utilizing Google ML Kit. Sub-second decode latency on mid-range Android chipsets. |
| **QR Code Engine** | `qr_flutter` | ^4.1.0 | Fast, high-density QR code vector rendering with configurable error correction (Level M/Q) for digital receipts. |
| **Staff Interfaces** | Flutter Multi-Platform | Web / Desktop / Tablet | Code reuse across Cashier and Gate Guard modules; shared state management, models, and networking code with the customer app. |
| **Backend Runtime** | Node.js | LTS 20.x | Non-blocking, event-driven I/O ideal for managing concurrent shopping sessions and asynchronous payment callbacks. |
| **Backend Framework**| Express.js | ^4.19.x | Lightweight, robust, industry-standard HTTP routing, flexible middleware architecture for security and validation. |
| **Cloud Database** | Cloud Firestore | NoSQL Datastore | Native real-time streaming listeners (`onSnapshot`), flexible document structure, automated cloud scalability, and offline caching. |
| **Identity & Auth** | Firebase Authentication | Admin SDK / Client SDK | Enterprise identity management, support for Email/Password, Phone OTP, Google OAuth, and custom role claims (`admin`, `guard`, `cashier`). |
| **Payment Gateways** | JazzCash & EasyPaisa | REST API Sandbox | Domestic market leaders in Pakistan; mobile account direct debit via merchant API endpoints. |
| **Cryptography** | Node Crypto / Dart Crypto | HMAC-SHA256 | Cryptographic signing of receipt QR tokens to eliminate forgery and client-side tampering. |

---

## 5. System Context Diagram

```mermaid
flowchart TD
    Customer([Retail Customer]) -->|Scans barcodes, manages cart, pays| CustomerApp[Customer Mobile App]
    Cashier([Store Cashier]) -->|Verifies cash, collects money| CashierApp[Cashier Terminal]
    GateGuard([Security Guard]) -->|Scans receipt QR, clears exit| GuardApp[Gate Guard Terminal]
    StoreManager([Store Manager]) -->|Monitors floor sessions & sales| ManagerApp[Manager Dashboard]

    CustomerApp -->|HTTPS REST & Firestore Listeners| Backend[Scan&Go Cloud Backend]
    CashierApp -->|HTTPS REST| Backend
    GuardApp -->|HTTPS REST & Firestore Listeners| Backend
    ManagerApp -->|HTTPS REST & Firestore Listeners| Backend

    Backend -->|Processes Wallets| JazzCash[JazzCash Merchant Gateway]
    Backend -->|Processes Wallets| EasyPaisa[EasyPaisa Merchant Gateway]
    Backend -->|Authenticates & Persists| Firebase[(Firebase Auth & Firestore)]
```

---

## 6. High-Level Architecture Diagram

```mermaid
graph TB
    subgraph ClientLayer ["Client Presentation Layer (Flutter)"]
        CA[Customer App - Android/iOS]
        CW[Cashier Workstation - Web/Desktop]
        GT[Gate Guard Terminal - Android Tablet]
        MD[Manager Dashboard - Web Admin]
    end

    subgraph GatewayLayer ["Application Gateway Layer (Node.js + Express)"]
        Router[API Route Dispatcher]
        AuthMW[JWT & RBAC Middleware]
        RateLimit[Rate Limiting & DDOS Protection]
        Validator[Input Schema Validator]
    end

    subgraph ServiceLayer ["Core Business Services Layer"]
        SessionSvc[Session & Cart Service]
        ProductSvc[Product Catalog Service]
        PaymentSvc[Hybrid Payment Service]
        CashSvc[Cash OTP Engine]
        ReceiptSvc[Cryptographic QR Receipt Service]
        GateSvc[Exit Validation Service]
        AuditSvc[Audit Logging Service]
    end

    subgraph DataLayer ["Data & Identity Layer (Firebase & External)"]
        FAuth[Firebase Authentication]
        FirestoreDB[(Cloud Firestore NoSQL)]
        JazzAPI[JazzCash API Gateway]
        EPAPI[EasyPaisa API Gateway]
    end

    CA --> RateLimit
    CW --> RateLimit
    GT --> RateLimit
    MD --> RateLimit

    RateLimit --> AuthMW
    AuthMW --> Validator
    Validator --> Router

    Router --> SessionSvc
    Router --> ProductSvc
    Router --> PaymentSvc
    Router --> CashSvc
    Router --> ReceiptSvc
    Router --> GateSvc
    Router --> AuditSvc

    AuthMW --> FAuth
    SessionSvc --> FirestoreDB
    ProductSvc --> FirestoreDB
    PaymentSvc --> JazzAPI
    PaymentSvc --> EPAPI
    PaymentSvc --> FirestoreDB
    CashSvc --> FirestoreDB
    ReceiptSvc --> FirestoreDB
    GateSvc --> FirestoreDB
    AuditSvc --> FirestoreDB

    CA -.->|Real-time Snapshot Listener| FirestoreDB
    GT -.->|Real-time Snapshot Listener| FirestoreDB
    MD -.->|Real-time Snapshot Listener| FirestoreDB
```

---

## 7. Component Architecture
The backend application is structured as a modular monolith adhering to Clean Architecture principles:
- **Routes Layer**: Handles HTTP protocol concerns, deserialization, and status code mapping.
- **Middleware Layer**: Enforces authentication, role authorization, rate limits, and request schema validation.
- **Service Layer**: Houses domain logic (cart calculations, OTP generation, token signing, session state transitions).
- **Data Access / Repository Layer**: Interfaces with the Firebase Admin SDK to perform transactional reads and writes to Firestore.

---

## 8. Frontend Architecture (Flutter Client)
The customer and staff interfaces share a cohesive modular architecture implemented in Dart/Flutter:

```
lib/
├── app.dart                   # Global MaterialApp, routing, and theme config
├── core/
│   ├── constants/             # API URLs, asset paths, layout constants
│   ├── errors/                # Failure models, exceptions, error mappers
│   ├── network/               # Dio HTTP client, Auth interceptor, retry policies
│   ├── security/              # Storage wrappers (FlutterSecureStorage)
│   ├── theme/                 # AppTheme, Colors (Navy #1B365D, Alert Red, Success Green)
│   └── utils/                 # Currency formatters, date formatters, validators
├── features/
│   ├── auth/                  # Login, Signup, Password Reset, AuthBloc
│   ├── catalog/               # Store catalog, category grids, search
│   ├── session/               # Active session controller, SessionBloc
│   ├── scanner/               # mobile_scanner wrapper, manual barcode dialog
│   ├── cart/                  # Cart state, item stepper, subtotal computation
│   ├── payment/               # Payment selection, wallet checkout, cash OTP screen
│   ├── receipt/               # Digital slip, qr_flutter vector renderer
│   ├── cashier/               # Cashier lookup by ID/OTP, payment confirmation
│   ├── gate_guard/            # Guard dashboard, QR scanner, PAID/UNPAID slips
│   └── manager/               # Real-time metrics widgets, audit logs view
└── main.dart                  # Application entry point & service initialization
```

---

## 9. Backend Architecture (Node.js + Express)
The backend service repository follows an industry-standard directory hierarchy:

```
backend/
├── src/
│   ├── config/                # Environment variables, Firebase Admin initialization
│   ├── constants/             # Session states, payment statuses, role enums
│   ├── controllers/           # HTTP Request Handlers (session, product, payment, gate)
│   ├── middlewares/           # authMiddleware, rbacMiddleware, validateRequest, rateLimiter
│   ├── models/                # TypeScript / JSDoc data interfaces and schemas
│   ├── routes/                # Express router definitions (/api/v1/...)
│   ├── services/              # Domain services (SessionService, PaymentService, etc.)
│   ├── utils/                 # cryptoHelper (HMAC signer), logger (Winston), apiResponse
│   └── app.js                 # Express server configuration & middleware assembly
├── tests/                     # Unit, integration, and load testing scripts
├── server.js                  # Process entry point & port listener
└── package.json
```

---

## 10. Firebase Architecture
1. **Firebase Authentication**:
   - Manages identity verification via Email/Password, Phone OTP, and Google OAuth.
   - Decoupled from application roles via **Custom User Claims**:
     ```json
     { "role": "CUSTOMER" | "CASHIER" | "GATE_GUARD" | "STORE_MANAGER" }
     ```
2. **Cloud Firestore**:
   - Document-oriented NoSQL database operating in `us-central` or `asia-south1`.
   - Native multi-region replication and low-latency snapshot streams.
   - Secured via declarative **Firestore Security Rules** enforcing role-based read/write access.

---

## 11. Database Design & Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ SHOPPING_SESSIONS : initiates
    STORES ||--o{ SHOPPING_SESSIONS : hosts
    STORES ||--o{ PRODUCTS : inventories
    SHOPPING_SESSIONS ||--|{ CART_ITEMS : contains
    SHOPPING_SESSIONS ||--o| CASH_OTPS : generates
    SHOPPING_SESSIONS ||--o| TRANSACTIONS : settles
    SHOPPING_SESSIONS ||--o| RECEIPTS : issues
    SHOPPING_SESSIONS ||--o{ AUDIT_LOGS : records

    USERS {
        string uid PK
        string full_name
        string email
        string phone
        string role
        timestamp created_at
    }

    PRODUCTS {
        string barcode PK
        string name
        string category
        float unit_price
        int stock_quantity
        string image_url
        boolean is_active
    }

    SHOPPING_SESSIONS {
        string session_id PK
        string customer_uid FK
        string store_id FK
        string status
        float subtotal
        float tax_amount
        float total_amount
        timestamp start_time
        timestamp end_time
    }

    CART_ITEMS {
        string barcode FK
        string name
        int quantity
        float unit_price
        float line_total
    }

    CASH_OTPS {
        string otp_code
        string otp_hash
        timestamp expires_at
        int attempts
        boolean is_redeemed
    }

    TRANSACTIONS {
        string transaction_id PK
        string payment_method
        float amount_paid
        string gateway_ref
        string status
        timestamp paid_at
    }

    RECEIPTS {
        string receipt_id PK
        string receipt_token
        string signature_hash
        timestamp issued_at
        timestamp exit_cleared_at
        string guard_uid FK
    }

    AUDIT_LOGS {
        string log_id PK
        string session_id FK
        string actor_uid FK
        string actor_role
        string event_type
        timestamp timestamp
    }
```

---

## 12. Firestore Collection Structure & Field Definitions

### 12.1 Collection: `users`
- **Document ID**: `uid` (Firebase Auth UID string)
- **Description**: Stores user identity, assigned role, and contact metadata.

| Field Name | Data Type | Validation Rules | Description |
|---|---|---|---|
| `uid` | String | Required, non-empty | Firebase Auth User Identifier |
| `full_name` | String | Max 100 chars | Customer or staff member's legal name |
| `email` | String | Valid email regex | Contact email address |
| `phone` | String | E.164 format (`+92...`) | Contact phone number |
| `role` | String | Enum: `CUSTOMER`, `CASHIER`, `GATE_GUARD`, `STORE_MANAGER` | System authorization role |
| `created_at` | Timestamp | ServerTimestamp | Account registration timestamp |
| `is_active` | Boolean | Default `true` | Account operational status |

### 12.2 Collection: `products`
- **Document ID**: `barcode` (String, e.g., `"91234567899"`)
- **Description**: Retail merchandise inventory items.

| Field Name | Data Type | Validation Rules | Description |
|---|---|---|---|
| `barcode` | String | 8 to 14 digits numeric | Universal Product Code / EAN barcode |
| `name` | String | 3 to 120 chars | Commercial product title |
| `category` | String | Non-empty | Department (e.g., Grocery, Beauty, Fashion) |
| `unit_price` | Number (Float) | Min 0.00 | Authoritative retail selling price in PKR |
| `stock_quantity`| Integer | Min 0 | Physical warehouse/shelf inventory count |
| `image_url` | String | Valid URL | Storage URL of product packaging photo |
| `is_active` | Boolean | Default `true` | Indicates if item is available for scanning |
| `updated_at` | Timestamp | ServerTimestamp | Last inventory/price update timestamp |

### 12.3 Collection: `shopping_sessions`
- **Document ID**: `session_id` (String, format: `SE-XXXXXX-AU`)
- **Description**: State machine document tracking an active retail shopping visit.

| Field Name | Data Type | Validation Rules | Description |
|---|---|---|---|
| `session_id` | String | Unique, non-empty | Session identifier displayed in UI |
| `customer_uid` | String | Foreign key to `users.uid` | Shopper who initiated session |
| `store_id` | String | Foreign key to store | Retail location code (e.g., `"happy_mart_01"`) |
| `status` | String | Enum: `ACTIVE`, `PENDING_PAYMENT`, `PAID`, `EXIT_CLEARED`, `CANCELLED`, `ABANDONED` | Master lifecycle state |
| `subtotal` | Number (Float) | Sum of line totals | Running total before taxes |
| `tax_amount` | Number (Float) | Min 0.00 | Calculated GST / sales tax in PKR |
| `total_amount` | Number (Float) | `subtotal + tax_amount` | Final payable amount in PKR |
| `items` | Array of Maps | Array of cart items | Snapshot array of scanned products (see below) |
| `cash_otp` | Map | Nullable | Sub-document containing OTP details (see below) |
| `payment` | Map | Nullable | Sub-document recording payment details |
| `receipt` | Map | Nullable | Sub-document storing exit verification token |
| `start_time` | Timestamp | ServerTimestamp | Session initiation timestamp |
| `end_time` | Timestamp | Nullable | Payment completion timestamp |

#### Nested Map: `items[]` in `shopping_sessions`
```json
{
  "barcode": "91234567899",
  "name": "Keratin Creamy Hair Mask",
  "quantity": 1,
  "unit_price": 2500.00,
  "line_total": 2500.00,
  "notes": ""
}
```

#### Nested Map: `cash_otp` in `shopping_sessions`
```json
{
  "otp_hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "expires_at": "2026-11-22T10:55:00Z",
  "attempts": 0,
  "is_verified": false,
  "cashier_uid": "cashier_emp_441"
}
```

#### Nested Map: `payment` in `shopping_sessions`
```json
{
  "method": "JAZZCASH", // JAZZCASH | EASYPAISA | BANK_CARD | HAND_CASH
  "transaction_id": "TXN_881928391",
  "gateway_ref": "JC_ORDER_19823912",
  "paid_amount": 2530.00,
  "paid_at": "2026-11-22T10:46:12Z"
}
```

#### Nested Map: `receipt` in `shopping_sessions`
```json
{
  "receipt_token": "a8f9c10e-8219-482a-9281-918239129841",
  "signature": "hmac_sha256_hex_digest_string",
  "issued_at": "2026-11-22T10:46:15Z",
  "is_redeemed": false,
  "cleared_at": null,
  "guard_uid": null
}
```

### 12.4 Collection: `audit_logs`
- **Document ID**: `log_id` (Auto-generated UUID string)
- **Description**: Immutable append-only audit trail for operational security.

| Field Name | Data Type | Validation Rules | Description |
|---|---|---|---|
| `log_id` | String | Unique UUID | Primary key |
| `session_id` | String | Non-empty | Linked shopping session |
| `actor_uid` | String | Non-empty | UID of user triggering the event |
| `actor_role` | String | Role enum | Role assumed during action |
| `event_type` | String | Enum: `SESSION_START`, `ITEM_SCANNED`, `CHECKOUT_INIT`, `PAYMENT_SUCCESS`, `CASH_CONFIRMED`, `EXIT_APPROVED`, `EXIT_REJECTED` | Categorical security event |
| `metadata` | Map | Flexible object | Contextual details (e.g., amount, IP address, item counts) |
| `timestamp` | Timestamp | ServerTimestamp | Precise UTC event timestamp |

---

## 13. REST API Specifications

### 13.1 Endpoint Summary Table

| HTTP Verb | Path | Purpose | Auth Required | Required Role |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register-profile` | Complete user profile creation | Yes (JWT) | Any |
| `POST` | `/api/v1/sessions/start` | Initialize active shopping visit | Yes (JWT) | `CUSTOMER` |
| `GET` | `/api/v1/sessions/:id` | Retrieve active session details | Yes (JWT) | `CUSTOMER`, `CASHIER`, `GATE_GUARD`, `STORE_MANAGER` |
| `POST` | `/api/v1/sessions/:id/items` | Add scanned item to cart | Yes (JWT) | `CUSTOMER` |
| `PATCH` | `/api/v1/sessions/:id/items/:barcode` | Modify item quantity or remove | Yes (JWT) | `CUSTOMER` |
| `DELETE` | `/api/v1/sessions/:id/cart` | Clear entire cart | Yes (JWT) | `CUSTOMER` |
| `POST` | `/api/v1/sessions/:id/cancel` | Cancel unpaid session | Yes (JWT) | `CUSTOMER` |
| `GET` | `/api/v1/products/:barcode` | Lookup product details by barcode | Yes (JWT) | Any |
| `POST` | `/api/v1/checkout/validate` | Freeze cart & lock prices | Yes (JWT) | `CUSTOMER` |
| `POST` | `/api/v1/payments/online/initiate`| Trigger JazzCash/EasyPaisa intent| Yes (JWT) | `CUSTOMER` |
| `POST` | `/api/v1/payments/online/webhook` | Receive payment gateway IPN | No (HMAC Signature)| Public (Gateway IP) |
| `POST` | `/api/v1/payments/cash/request-otp`| Generate 10-minute Cash OTP | Yes (JWT) | `CUSTOMER` |
| `POST` | `/api/v1/cashier/verify-payment` | Cashier confirms cash payment | Yes (JWT) | `CASHIER` |
| `POST` | `/api/v1/gate/verify-receipt` | Gate guard validates exit QR | Yes (JWT) | `GATE_GUARD` |
| `POST` | `/api/v1/gate/clear-exit` | Gate guard marks exit approved | Yes (JWT) | `GATE_GUARD` |
| `GET` | `/api/v1/manager/metrics` | Fetch real-time store metrics | Yes (JWT) | `STORE_MANAGER` |

---

## 14. API Request and Response Examples

### 14.1 Start Session (`POST /api/v1/sessions/start`)
- **Request Body**:
```json
{
  "store_id": "happy_mart_01"
}
```
- **Success Response (`201 Created`)**:
```json
{
  "success": true,
  "data": {
    "session_id": "SE-233689-AU",
    "customer_uid": "usr_haris_233689",
    "store_id": "happy_mart_01",
    "status": "ACTIVE",
    "start_time": "2026-11-22T10:15:00.000Z",
    "subtotal": 0.00,
    "tax_amount": 0.00,
    "total_amount": 0.00,
    "items": []
  }
}
```

### 14.2 Add Item to Cart (`POST /api/v1/sessions/:id/items`)
- **Request Body**:
```json
{
  "barcode": "91234567899",
  "quantity": 1,
  "notes": "Fragile packaging"
}
```
- **Success Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "session_id": "SE-233689-AU",
    "items_count": 1,
    "subtotal": 2500.00,
    "tax_amount": 30.00,
    "total_amount": 2530.00,
    "added_item": {
      "barcode": "91234567899",
      "name": "Keratin Creamy Hair Mask",
      "quantity": 1,
      "unit_price": 2500.00,
      "line_total": 2500.00
    }
  }
}
```

### 14.3 Request Cash OTP (`POST /api/v1/payments/cash/request-otp`)
- **Request Body**:
```json
{
  "session_id": "SE-233689-AU"
}
```
- **Success Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "session_id": "SE-233689-AU",
    "otp_code": "4812",
    "expires_at": "2026-11-22T10:55:00.000Z",
    "expires_in_seconds": 600,
    "total_payable": 2530.00,
    "instructions": "Present code 4812 and cash to any fast-track cashier counter."
  }
}
```

### 14.4 Cashier Verify & Confirm Payment (`POST /api/v1/cashier/verify-payment`)
- **Request Body**:
```json
{
  "session_id": "SE-233689-AU",
  "otp_code": "4812",
  "cash_received": 2530.00
}
```
- **Success Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "session_id": "SE-233689-AU",
    "status": "PAID",
    "amount_settled": 2530.00,
    "verified_by": "cashier_emp_441",
    "paid_at": "2026-11-22T10:48:30.000Z"
  }
}
```

### 14.5 Gate Guard Verify QR (`POST /api/v1/gate/verify-receipt`)
- **Request Body**:
```json
{
  "raw_qr_payload": "eyJzZXNzaW9uSWQiOiJTRS0yMzM2ODktQVUiLCJ0b2tlbiI6ImE4ZjljMTBlLTgyMTktNDgyYS05MjgxLTkxODIzOTEyOTg0MSIsInRpbWVzdGFtcCI6MTc5NTM0NDUxNX0=.8b64e0d9b4b0245a4a58b8"
}
```
- **Success Response (`200 OK` - Valid Paid Slip)**:
```json
{
  "success": true,
  "verification_status": "PAID",
  "session_details": {
    "session_id": "SE-233689-AU",
    "receipt_no": "233689-SE",
    "customer_name": "Muhammad Haris",
    "total_amount": 2530.00,
    "payment_method": "Hand Cash",
    "paid_at": "2026-11-22T10:48:30.000Z",
    "item_count": 1,
    "items": [
      {
        "name": "Keratin Creamy Hair Mask",
        "quantity": 1,
        "price": 2500.00
      }
    ]
  }
}
```
- **Error Response (`402 Payment Required` - Unpaid Slip)**:
```json
{
  "success": false,
  "verification_status": "UNPAID",
  "error": {
    "code": "SESSION_NOT_PAID",
    "message": "Security Alert: This session has not been settled. Do not clear exit.",
    "session_id": "SE-233689-AU"
  }
}
```

---

## 15. API Error Handling Architecture
Standardized RFC-7807 compliant error format across all backend responses:

```json
{
  "success": false,
  "error": {
    "code": "ITEM_OUT_OF_STOCK",
    "message": "Product Keratin Creamy Hair Mask only has 0 units remaining.",
    "details": {
      "barcode": "91234567899",
      "available_stock": 0,
      "requested_quantity": 1
    },
    "timestamp": "2026-11-22T10:20:00.000Z"
  }
}
```

| HTTP Status | Semantic Error Code | Scenario |
|---|---|---|
| `400 Bad Request` | `VALIDATION_FAILED` | Malformed payload or invalid barcode format |
| `401 Unauthorized` | `INVALID_AUTH_TOKEN` | Missing, expired, or invalid Firebase ID token |
| `403 Forbidden` | `INSUFFICIENT_PERMISSIONS` | User role lacks access to requested endpoint |
| `404 Not Found` | `RESOURCE_NOT_FOUND` | Barcode or Session ID does not exist |
| `409 Conflict` | `SESSION_ALREADY_ACTIVE` | Customer attempted starting a second session |
| `410 Gone` | `TOKEN_EXPIRED` | Cash OTP or Exit QR receipt token expired |
| `422 Unprocessable`| `INVALID_SESSION_STATE` | Attempted cart modification on a PAID session |
| `429 Too Many Req` | `RATE_LIMIT_EXCEEDED` | Exceeded 100 requests per minute quota |
| `500 Server Error` | `INTERNAL_SYSTEM_FAULT` | Unexpected database or backend execution crash |

---

## 16. Authentication Token Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as Flutter Client
    participant FAuth as Firebase Authentication
    participant NodeAPI as Node.js Backend API
    participant Firestore as Cloud Firestore

    User->>App: Enter credentials (Email / Password)
    App->>FAuth: signInWithEmailAndPassword()
    FAuth-->>App: Return UserCredential & ID Token (JWT)
    
    Note over App,NodeAPI: Making Authenticated Requests
    App->>NodeAPI: HTTP GET /api/v1/sessions/:id (Header: Bearer <ID_TOKEN>)
    NodeAPI->>FAuth: admin.auth().verifyIdToken(token)
    FAuth-->>NodeAPI: Decoded Token (UID, custom claims: role=CUSTOMER)
    
    NodeAPI->>NodeAPI: Validate RBAC & Session Ownership (UID == session.customer_uid)
    NodeAPI->>Firestore: Execute authorized read/write
    Firestore-->>NodeAPI: Document snapshot
    NodeAPI-->>App: Return JSON payload
```

---

## 17. Shopping Session & Barcode Scanning Workflow

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant App as Mobile App
    participant API as Node.js API
    participant DB as Cloud Firestore

    C->>App: Points camera at product barcode
    App->>App: mobile_scanner decodes EAN-13 string
    App->>API: GET /api/v1/products/:barcode
    API->>DB: Query products collection by document ID
    alt Product Exists & Active
        DB-->>API: Return product details
        API-->>App: 200 OK (Name, Price, Image, Stock)
        App->>C: Display 'Add to Cart' bottom sheet modal
        C->>App: Adjusts quantity (e.g. 1) & taps 'Add to Cart'
        App->>API: POST /api/v1/sessions/:id/items
        API->>DB: Atomically append item & recalculate totals
        DB-->>API: Write confirmed
        API-->>App: 200 OK with updated totals
    else Product Not Listed
        DB-->>API: Null document
        API-->>App: 404 Not Found (BARCODE_NOT_RECOGNIZED)
        App->>C: Show Error Dialog & Offer Manual Barcode Entry
    end
```

---

## 18. Cash OTP Verification Workflow

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant App as Customer Mobile App
    participant API as Node.js Backend API
    participant DB as Cloud Firestore
    actor Cashier as Store Cashier
    participant CW as Cashier Workstation

    C->>App: Selects 'Hand Cash' on Receipt screen
    App->>API: POST /api/v1/payments/cash/request-otp
    API->>API: Generate random 4-digit numeric OTP (e.g., '4812')
    API->>API: Compute SHA-256 hash of OTP
    API->>DB: Save otp_hash, expires_at (Now + 10m), attempts=0
    API-->>App: Return OTP '4812' and 10-minute countdown
    
    C->>Cashier: Hands physical cash and shows Session ID / OTP
    Cashier->>CW: Enters Session ID / OTP & taps 'Verify'
    CW->>API: POST /api/v1/cashier/verify-payment
    API->>DB: Fetch session & verify OTP hash and expiration
    alt Hash matches & Time < 10 mins & Cash Verified
        API->>DB: Set status = 'PAID', is_verified = true, cashier_uid
        API->>DB: Trigger receipt token generation
        API-->>CW: Return 200 OK (Final Status: Payment Successful)
        DB-->>App: Real-time listener triggers receipt view on customer phone
    else Invalid OTP or Expired
        API-->>CW: 400 Bad Request (Invalid / Expired OTP)
        CW->>Cashier: Display Error Alert
    end
```

---

## 19. QR Receipt Generation, Verification & Redemption

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant App as Customer Mobile App
    participant API as Node.js Backend API
    participant DB as Cloud Firestore
    actor Guard as Gate Guard
    participant GT as Guard Terminal

    Note over API,DB: Immediate Trigger on Payment Success
    API->>API: Generate unique receipt_token UUID
    API->>API: Compute HMAC-SHA256(secret, sessionId + token + timestamp)
    API->>DB: Store receipt metadata (is_redeemed: false)
    DB-->>App: Firestore snapshot updates with signed QR token
    App->>C: Render high-density vector QR code (qr_flutter)
    
    Note over C,GT: Store Exit Turnstile
    C->>Guard: Presents QR Code on mobile screen
    Guard->>GT: Scans QR code using terminal camera
    GT->>API: POST /api/v1/gate/verify-receipt (raw_qr_payload)
    API->>API: Decouple payload & verify HMAC signature
    alt Signature Valid & Status == PAID & is_redeemed == false
        API-->>GT: 200 OK (PAID Slip: Green, itemized receipt)
        Guard->>GT: Inspects cart & taps 'Approve Exit'
        GT->>API: POST /api/v1/gate/clear-exit
        API->>DB: Set is_redeemed = true, status = 'EXIT_CLEARED'
        API-->>GT: Exit Confirmed
        DB-->>App: Transitions customer screen to 'Ending Greeting'
    else Status == UNPAID or Token Tampered
        API-->>GT: 402 Payment Required (UNPAID Slip: High-contrast Red)
        GT->>Guard: Triggers audible alert & denies exit
    else is_redeemed == true
        API-->>GT: 410 Gone (ALREADY_EXITED: Alert duplicate scan)
        GT->>Guard: Denies exit & flags security team
    end
```

---

## 20. Real-Time Synchronization Architecture
Cloud Firestore's WebSocket connection powers immediate event propagation:
1. **Cashier-to-Customer Sync**: Customer device registers `snapshots()` listener on `shopping_sessions/{sessionId}`. As soon as a cashier clicks "Paid", the customer's UI automatically transitions from the waiting screen to the signed digital receipt view without manual polling.
2. **Floor-to-Guard Sync**: The Gate Guard dashboard listens to `shopping_sessions.where('status', 'in', ['PAID', 'PENDING_PAYMENT'])`. The live list updates in real time with green `Streaming` indicator.
3. **Manager Dashboard Sync**: Listens to an aggregated metrics document `store_metrics/{storeId}` updated by Cloud Functions or backend triggers on every transaction event.

---

## 21. Audit Logging Architecture
Every critical lifecycle event writes an append-only document to the `audit_logs` collection:
- **Actors Tracked**: Customer UID, Cashier Staff UID, Gate Guard UID, System Worker.
- **Events Logged**: Session creation, barcode lookup failures, price overrides, OTP verification attempts, payment webhook receipts, gate exit approvals, gate exit rejections.
- **Immutability**: Firestore security rules strictly forbid `update` or `delete` actions on `audit_logs` for all client roles.

---

## 22. Environment Configuration & Secrets Management

```env
# Application Runtime
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1

# Firebase Admin Credentials
FIREBASE_PROJECT_ID=scango-fyp-prod
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@scango-fyp-prod.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC3...-----END PRIVATE KEY-----\n"

# Cryptographic Keys
QR_HMAC_SECRET=c2NhbmdvLXNlY3JldC1oYXNoLWtleS1meXAtMjAyNg==
CASH_OTP_SALT=OTRfU0FMVF9GWVBTQ0FOR08=

# Payment Gateway Sandboxes
JAZZCASH_MERCHANT_ID=MC19823
JAZZCASH_PASSWORD=test_password_123
JAZZCASH_INTEGRITY_SALT=jazzcash_salt_key_99182
JAZZCASH_RETURN_URL=https://api.scango.pk/api/v1/payments/online/webhook

EASYPAISA_STORE_ID=EP_STORE_441
EASYPAISA_HASH_KEY=easypaisa_secret_hash_2026
```

---

## 23. Development, Build and Deployment Architecture

```mermaid
graph LR
    subgraph DevelopmentEnvironment ["Local Development Environment"]
        DevLaptop["Dev Workstation (VS Code / Android Studio)"]
        FlutterRun["Flutter Run (Android Emulator / Web)"]
        NodeNodemon["Node.js + Express (Localhost:5000)"]
        FirebaseEmu["Firebase Emulator Suite"]
    end

    subgraph CI_CD ["CI / CD & Version Control"]
        GitHub["GitHub Repository (Branches: main, dev)"]
        GH_Actions["GitHub Actions (Lint, Test, Docker Build)"]
    end

    subgraph ProductionCloud ["Cloud Hosting Tier"]
        Render["Render / Railway (Node.js API Container)"]
        FirebaseHosting["Firebase Hosting (Cashier / Guard / Manager Web)"]
        FirebaseProd["Google Cloud Firestore & Auth (Production)"]
    end

    DevLaptop --> FlutterRun
    DevLaptop --> NodeNodemon
    NodeNodemon --> FirebaseEmu

    DevLaptop -->|Git Push| GitHub
    GitHub --> GH_Actions
    GH_Actions -->|Deploy Backend| Render
    GH_Actions -->|Deploy Web Apps| FirebaseHosting
    Render --> FirebaseProd
    FirebaseHosting --> FirebaseProd
```

---

## 24. Testing Strategy
1. **Unit Testing**:
   - Dart unit tests for cart calculation logic (subtotal, GST tax math, quantity bounds).
   - Node.js Jest tests for OTP generation, expiration logic, and HMAC-SHA256 signature verification.
2. **Integration Testing**:
   - Postman / Supertest test collections covering all 16 REST endpoints with mock Firebase tokens.
3. **Simulated Concurrency & Load Testing**:
   - Artillery / k6 script executing 50 concurrent simulated customer sessions (scanning 5 items, calling checkout, requesting OTP, verifying exit) to measure Firestore latency and API response times under load.
4. **Hardware Testing**:
   - Real-device barcode decode testing across varied Android hardware (Samsung Galaxy A-series, Xiaomi Redmi Note) with differing ambient lighting and camera focal lengths.

---

## 25. Technical Risks & Architectural Mitigations

| Risk ID | Risk Description | Architectural Mitigation |
|---|---|---|
| **TR-01** | Mobile device loses connectivity mid-session | Local cart persistence in SQLite/Hive; local state rehydrated on reconnection. |
| **TR-02** | Customer tampers with local prices before checkout | Server calculates all totals from authoritative Firestore product records; client prices ignored. |
| **TR-03** | Screenshot sharing of exit QR receipts | QR payload contains single-use server token; gate redemption permanently sets `is_redeemed = true`. |
| **TR-04** | Brute force guessing of 4-digit Cash OTP | Rate limit to max 3 verification attempts per session ID; 10-minute automated expiration. |
| **TR-05** | Double-scan of barcode adding unwanted quantities | Viewfinder implements a 1.5-second debounce window before accepting duplicate barcode decodes. |

---

## 26. Future Architectural Improvements
1. **Microservices Decomposition**: Segregating Payment and QR Verification into isolated Cloud Functions to decouple core checkout from third-party gateway latency.
2. **Computer Vision Verification Microservice**: Deploying an edge Python/YOLOv8 container to visually cross-check cart contents against scanned receipt items at the exit gate.
3. **Offline Mesh Network**: Local Bluetooth or Wi-Fi Direct peer-to-peer receipt validation when external cloud internet is entirely severed.

---
*End of TECHNICAL_ARCHITECTURE.md*
