# Product Requirements Document (PRD)
## Scan&Go: Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector

---

## 1. Document Information
- **Project Name**: Scan&Go - Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector
- **Document Version**: 1.0.0
- **Document Status**: Approved Baseline / Under Architectural Review
- **Last Updated**: November 22, 2026
- **Document Owner**: Lead Technical Architect & Product Manager (Scan&Go Dev Team)
- **Academic Context**: Final Year Project (FYP-I & FYP-II), Department of Computer Science, Air University Islamabad
- **Supervisory Team**: Hafiz Anas Ali (Supervisor), Muhammad Haseeb Nasir (Co-Supervisor)
- **Primary Authors**: Muhammad Haris Nisar (Reg: 233689), M Waleed Qasim (Reg: 233694)

---

## 2. Executive Summary
Scan&Go is a mobile-first, decentralized retail self-checkout and queue mitigation ecosystem engineered specifically for the challenges of Pakistan's retail environment. Traditional supermarket billing counters rely entirely on manual barcode scanning and cashier billing, resulting in severe bottlenecks during peak hours, weekends, and festive seasons (such as Eid and Ramadan). Scan&Go transfers barcode scanning, product lookup, and cart management directly onto customer smartphones via a cross-platform Flutter application.

To serve Pakistan's hybrid cash-and-digital retail economy, the platform provides dual checkout pathways: direct merchant digital payment integrations (JazzCash, EasyPaisa, Bank Cards) and a secure, time-bound One-Time Password (OTP) / Session verification mechanism for cash-paying customers at designated fast-track cashier counters. Transactions conclude with a single-use, cryptographically verifiable digital QR receipt presented to store gate guards, eliminating traditional checkout lines and preventing retail inventory shrinkage.

---

## 3. Problem Statement
1. **Prolonged Waiting Times & Queue Bottlenecks**: High-footfall retail stores across Pakistan experience customer wait times often exceeding 25 to 45 minutes at billing counters during sales events and peak retail hours.
2. **High Infrastructure & Operational Costs**: Traditional checkout requires dedicated physical lanes, high-end PC terminals, handheld barcode scanners, continuous cashier staffing, and thermal paper consumables.
3. **Cash-Dominant Economy**: Unlike Western markets where automated self-checkout relies exclusively on credit/debit cards, over 60% of retail transactions in Pakistani tier-1 and tier-2 stores involve physical cash or domestic mobile wallets (JazzCash, EasyPaisa), rendering standard international self-checkout models ineffective.
4. **Inventory Shrinkage & Retail Fraud**: Transitioning to customer-led scanning introduces risks of unscanned items, cart tampering, and receipt screenshot counterfeiting at exit doors if strict real-time audit mechanisms are absent.

---

## 4. Product Vision
To establish an open, accessible, and scalable retail self-checkout standard in Pakistan that transforms the conventional supermarket visit into a frictionless, cashier-autonomous experience while preserving transaction integrity, preventing shrinkage, and natively bridging digital and cash payment channels.

---

## 5. Product Goals
1. **Queue Elimination**: Reduce peak-hour customer wait times at retail checkouts by at least 65%.
2. **Hybrid Payment Accessibility**: Offer seamless dual checkout paths accommodating both domestic digital wallets (JazzCash, EasyPaisa) and counter-verified cash transactions.
3. **Loss Prevention & Shrinkage Control**: Ensure 100% of store exits are verified against single-use, authenticated digital receipt tokens.
4. **Low Adoption Cost for Retailers**: Deliver a distributed cloud-backed platform operating on standard customer smartphones and commodity Android tablets/workstations without expensive smart carts or RFID hardware.
5. **Operational Visibility**: Supply retail managers and floor supervisors with real-time operational metrics covering store traffic, active sessions, and revenue flows.

---

## 6. Measurable Objectives
- **OBJ-01**: Average camera barcode detection latency under **800 milliseconds** on mid-range Android devices.
- **OBJ-02**: Real-time cloud cart synchronization latency under **1.2 seconds** across active shopping sessions.
- **OBJ-03**: Gate guard receipt verification and exit clearance completed within **40 seconds** per customer.
- **OBJ-04**: 100% invalidation rate for expired or previously scanned QR receipt tokens (zero token reuse).
- **OBJ-05**: Successful execution of multi-user load testing supporting at least **50 concurrent active shopping sessions** in a simulated supermarket deployment.

---

## 7. Target Users and User Personas

### Persona 1: The Modern Urban Shopper (Customer)
- **Profile**: Salman, 28 years old, Software Engineer in Islamabad.
- **Context**: Shops for groceries and household goods after office hours at local hypermarkets.
- **Pain Point**: Frustrated by spending 30 minutes in line for just 5 items; prefers paying digitally via mobile wallet (JazzCash / EasyPaisa) directly on his smartphone.
- **App Need**: Fast camera barcode scanning, clear price and item breakdown, direct mobile checkout, and swift exit clearance without waiting in cashier lines.

### Persona 2: The Cash-Preferring Consumer (Customer)
- **Profile**: Mrs. Parveen, 46 years old, Homemaker in Rawalpindi.
- **Context**: Does weekly family grocery shopping; relies on cash allowances.
- **Pain Point**: Wants to avoid long lines with heavy carts, but does not use online banking or credit cards.
- **App Need**: Clear visibility of total cart value before reaching the counter, ability to scan own items, and an easy cash hand-off workflow using a simple code.

### Persona 3: The Retail Counter Cashier (Staff)
- **Profile**: Tariq, 22 years old, Counter Cashier at Happy Mart.
- **Context**: Manages customer payments during rush hours.
- **Pain Point**: Repetitive strain and cashier fatigue from scanning hundreds of individual products manually from carts.
- **App Need**: Quick customer lookup via Session ID or OTP, instant display of verified total amount, one-click payment confirmation, and zero cart scanning required.

### Persona 4: The Store Exit Gate Guard (Staff)
- **Profile**: Gul Khan, 35 years old, Security Officer at store exit.
- **Context**: Ensures all exiting patrons have legitimately paid for their goods.
- **Pain Point**: Misinterprets physical paper receipts, struggles to spot unpaid items in large shopping bags during crowded exits.
- **App Need**: Handheld scanner interface displaying instant **PAID (Green)** or **UNPAID (Red)** verification slips, itemized counts for rapid visual auditing, and instant exit clearance.

### Persona 5: The Store General Manager (Administrator)
- **Profile**: Usman, 42 years old, Store Operations Manager.
- **Context**: Oversees store profitability, inventory security, staff throughput, and customer satisfaction.
- **Pain Point**: Lacks real-time data on active store occupancy and payment settlement breakdowns until end-of-day POS reconciliation.
- **App Need**: Real-time dashboard showing active floor sessions, live revenue streams, staff confirmation logs, and fraud alerts.

---

## 8. User Roles and Permissions Overview

```
+----------------------------------------------------------------------------------+
|                               USER ROLE HIERARCHY                                |
+----------------------------------------------------------------------------------+
| 1. Customer      : Personal shopping session, cart management, payments, receipts |
| 2. Cashier       : Cash session lookup, OTP validation, cash payment confirmation |
| 3. Gate Guard    : Exit QR scanning, payment status validation, exit approval    |
| 4. Store Manager : Real-time store analytics, session monitoring, audit logs     |
+----------------------------------------------------------------------------------+
```

---

## 9. Core Features and Functional Requirements

### 9.1 Module Index
- **MOD-01: Authentication & Identity Management**
- **MOD-02: Shopping Session Controller**
- **MOD-03: Barcode Scanning & Product Identification**
- **MOD-04: Shopping Cart & Total Calculation Engine**
- **MOD-05: Checkout & Payment Router**
- **MOD-06: Cash Verification & Cashier Module**
- **MOD-07: Cryptographic Digital QR Receipt Generation**
- **MOD-08: Gate Guard Exit Verification Module**
- **MOD-09: Store Manager Operations & Analytics Dashboard**
- **MOD-10: Audit Logging & System Security Engine**

---

## 10. Detailed Feature Descriptions

### 10.1 Customer Mobile Application
- **Onboarding & Auth**: Secure account creation with Firebase Authentication (Email/Password, Google OAuth). Profile maintains contact phone, saved payment handles, and shopping history.
- **Session Initiation**: The customer initiates an active store session by tapping "Start Session" on the Home interface or scanning a store-entry QR code. The system issues an active `sessionId` (e.g., `SE-233689-AU`).
- **Product Scanning**: Utilizing the smartphone camera via `mobile_scanner`, the customer scans standard retail barcodes (EAN-13, UPC-A, Code-128). An integrated numeric keypad allows manual entry if barcodes are torn or unreadable.
- **Cart Management**: Real-time cart synchronization updates the running subtotal, itemized tax (where applicable), and quantity counters. Items can be incremented, decremented, or removed.
- **Checkout Review**: Prior to payment, the cart locks to prevent price alteration attacks. The customer selects between Online Payment (JazzCash, EasyPaisa, Debit/Credit Card) or Cash Payment at Counter.
- **Cash Flow (OTP)**: When cash is selected, the application generates a time-bound 4-digit OTP tied to the session ID. The customer presents this code and cash to a fast-track cashier.
- **Digital Receipt**: Following successful payment (either online gateway callback or cashier confirmation), a cryptographically signed QR receipt is generated.
- **Exit Verification**: At the store exit, the customer presents the QR receipt on their smartphone screen to the Gate Guard's scanner.

### 10.2 Cashier Interface
- **Session & OTP Lookup**: Provides a high-efficiency single-input form allowing cashiers to enter either the customer's Session ID or generated Cash OTP.
- **Payment Verification Screen**: Instantly fetches the verified cart subtotal, tax, final payable amount, and customer metadata from Firestore.
- **One-Click Confirmation**: Cashier collects the physical currency, taps "Paid", and the system atomically updates the session status to `PAID`, triggering receipt issuance on the customer's mobile device via real-time cloud listeners.

### 10.3 Gate Guard Verification Terminal
- **Rapid QR Scanner**: Guard uses a dedicated tablet or handheld mobile device running the guard interface to scan the customer's QR receipt.
- **Verification Slips**:
  - **PAID State**: High-contrast blue/green interface displaying Receipt Number, timestamp, "Paid via Wallet/Cash" badge, item count, and full product list for visual spot-checking.
  - **UNPAID / INVALID State**: High-contrast red flashing interface alerting the guard of an unpaid cart, expired token, or tampered receipt.
- **Exit Clearance**: Guard verifies physical cart items against the digital slip and taps "Approve Exit", permanently invalidating the token and completing the session.

### 10.4 Store Manager Dashboard
- **Floor Monitoring**: Live count of active in-store shopping sessions and current shopping durations.
- **Transaction Metrics**: Real-time sales tallies, breakdown by payment method (JazzCash, EasyPaisa, Cards, Cash), and average basket sizes.
- **Security & Exceptions**: Instant visibility of flagged unpaid exit attempts, session cancellations, and cashier override logs.

---

## 11. User Stories

| ID | As a... | I want to... | So that I can... |
|---|---|---|---|
| **US-01** | Customer | Scan item barcodes with my phone camera | Add items to my basket without waiting for a cashier. |
| **US-02** | Customer | Enter barcodes manually via an on-screen keypad | Add products whose barcodes are scratched, crinkled, or unreadable. |
| **US-03** | Customer | View a live updated total of my shopping basket | Stay aware of my spending before reaching checkout. |
| **US-04** | Customer | Pay using my JazzCash or EasyPaisa mobile account | Complete my purchase entirely on my smartphone and skip the lines. |
| **US-05** | Customer | Pay with cash at a fast-track counter using an OTP | Shop autonomously even when I do not have digital banking. |
| **US-06** | Customer | Receive a clear digital QR receipt on my screen | Present proof of payment to the security guard at the exit door. |
| **US-07** | Cashier | Search a customer's session by ID or OTP | Collect cash and confirm payment in under 15 seconds without scanning items. |
| **US-08** | Gate Guard | Scan a customer's QR receipt using my terminal | Instantly confirm payment status and spot-check bag contents. |
| **US-09** | Gate Guard | See an unmistakable red alert if a receipt is unpaid or fake | Prevent unpaid merchandise from leaving the premises. |
| **US-10** | Store Manager | View real-time store revenue and active shopping sessions | Monitor store operational health, throughput, and checkout bottlenecks. |

---

## 12. End-to-End User Workflows

```mermaid
flowchart TD
    Start([Customer Enters Store]) --> Login[Authenticate via Mobile App]
    Login --> StartSession[Tap 'Start Session' -> Active Session ID Issued]
    StartSession --> ScanItem[Scan Product Barcode with Camera / Manual Entry]
    ScanItem --> ProductLookup{Product Valid & In Stock?}
    ProductLookup -- No --> ShowError[Display 'Item Not Found' Error]
    ShowError --> ScanItem
    ProductLookup -- Yes --> AddCart[Select Quantity & Add to Cart]
    AddCart --> MoreItems{Continue Shopping?}
    MoreItems -- Yes --> ScanItem
    MoreItems -- No --> ReviewCart[Review Cart & Proceed to Checkout]
    
    ReviewCart --> ChoosePay{Select Payment Method}
    
    ChoosePay -- JazzCash / EasyPaisa / Card --> OnlinePay[Process Merchant Gateway API]
    OnlinePay --> OnlineStatus{Payment Success?}
    OnlineStatus -- No --> PayRetry[Prompt Retry or Select Cash]
    PayRetry --> ChoosePay
    OnlineStatus -- Yes --> GenerateReceipt
    
    ChoosePay -- Cash at Counter --> GenOTP[System Generates 10-Min Cash OTP]
    GenOTP --> CashierQueue[Proceed to Fast-Track Cashier Counter]
    CashierQueue --> CashierLookup[Cashier Enters Session ID / OTP]
    CashierLookup --> CashierCollect[Cashier Collects Cash & Taps 'Paid']
    CashierCollect --> CashierSync[Backend Updates Status to PAID]
    CashierSync --> GenerateReceipt[Generate Cryptographic QR Receipt]
    
    GenerateReceipt --> GateExit[Customer Proceeds to Store Exit]
    GateExit --> GuardScan[Gate Guard Scans Receipt QR]
    GuardScan --> GuardValidation{Status == PAID & Token Valid?}
    GuardValidation -- No --> GuardAlert[Red UNPAID Alert / Exit Denied]
    GuardValidation -- Yes --> GuardTally[Guard Spot-Checks Bags & Clears Exit]
    GuardTally --> InvalidateToken[Backend Marks Token USED & Session COMPLETED]
    InvalidateToken --> End([Customer Departs Store])
```

---

## 13. Business Rules
- **BR-01 (Session Uniqueness)**: A customer account may have only **one** active shopping session at any given time.
- **BR-02 (Price Authority)**: Product pricing is strictly authoritative on the server database. Client devices cannot dictate or override unit prices.
- **BR-03 (Cart Immutability)**: Once checkout is initiated and payment status moves to `PENDING_PAYMENT` or `PAID`, cart items, quantities, and notes become strictly immutable.
- **BR-04 (OTP Validity)**: Cash payment OTPs expire after exactly **10 minutes**. A maximum of 3 incorrect validation attempts is allowed before the OTP is invalidated.
- **BR-05 (Single-Use Exit QR)**: An exit QR receipt token can be approved for exit by a gate guard exactly **once**. Subsequent scans must return `ALREADY_EXITED`.
- **BR-06 (Tax Calculation)**: Product prices display inclusive of applicable provincial sales tax (GST), with line-item tax rates explicitly broken down on the final receipt.
- **BR-07 (Session Expiration)**: Unpaid active sessions with zero scanning activity for more than 90 minutes are automatically marked `ABANDONED`.

---

## 14. Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> CREATED: User taps 'Start Session'
    CREATED --> ACTIVE: Session ID allocated & Firestore record initialized
    ACTIVE --> ACTIVE: Add, modify, or remove cart items
    ACTIVE --> CANCELLED: Customer cancels session before checkout
    ACTIVE --> ABANDONED: Inactive > 90 minutes without checkout
    ACTIVE --> PENDING_PAYMENT: Customer taps 'Checkout'
    PENDING_PAYMENT --> ACTIVE: Payment failed or cancelled by user
    PENDING_PAYMENT --> PAID: Payment confirmed (Online Gateway callback or Cashier verification)
    PAID --> EXIT_CLEARED: Gate Guard scans QR and confirms exit
    EXIT_CLEARED --> COMPLETED: Audit log written and session archived
    COMPLETED --> [*]
    CANCELLED --> [*]
    ABANDONED --> [*]
```

---

## 15. Payment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> INITIATED: Payment method chosen at checkout
    
    state OnlinePayment {
        INITIATED --> GATEWAY_PROCESSING: Direct API call to JazzCash / EasyPaisa
        GATEWAY_PROCESSING --> GATEWAY_FAILED: User rejected MPIN or timeout
        GATEWAY_PROCESSING --> GATEWAY_SUCCESS: IPN callback verified
    }
    
    state CashPayment {
        INITIATED --> OTP_GENERATED: 10-min OTP generated & displayed
        OTP_GENERATED --> OTP_EXPIRED: 10 minutes elapse without verification
        OTP_GENERATED --> CASH_VERIFIED: Cashier enters Session ID/OTP & confirms
    }
    
    GATEWAY_FAILED --> FAILED: Logged to session
    OTP_EXPIRED --> FAILED: Requires OTP regeneration
    FAILED --> [*]
    
    GATEWAY_SUCCESS --> SETTLED: Marked PAID in database
    CASH_VERIFIED --> SETTLED: Marked PAID in database
    SETTLED --> [*]
```

---

## 16. QR Receipt Lifecycle

```mermaid
stateDiagram-v2
    [*] --> TOKEN_GENERATED: Triggered upon session status = PAID
    TOKEN_GENERATED --> QR_DISPLAYED: Encrypted HMAC token displayed in Customer App
    QR_DISPLAYED --> SCANNED_BY_GUARD: Gate Guard camera reads QR code
    SCANNED_BY_GUARD --> VALIDATION_FAILED: Token tampered, expired, or unpaid
    SCANNED_BY_GUARD --> VALIDATION_SUCCESS: Signature valid & status == PAID
    VALIDATION_FAILED --> FLAGGED: Red alert on guard terminal; security alerted
    VALIDATION_SUCCESS --> EXIT_APPROVED: Guard approves physical exit
    EXIT_APPROVED --> TOKEN_EXPIRED: Token marked permanently REDEEMED
    TOKEN_EXPIRED --> [*]
    FLAGGED --> [*]
```

---

## 17. Functional Requirements Specification

### Authentication & User Management (FR-AUTH)
- `FR-AUTH-001`: System shall allow customers to register using Full Name, Email, Password, and Phone Number.
- `FR-AUTH-002`: System shall support password reset workflows via email link and numeric verification code.
- `FR-AUTH-003`: System shall support social authentication using Google Sign-In.
- `FR-AUTH-004`: System shall enforce Role-Based Access Control (RBAC) across four roles: `CUSTOMER`, `CASHIER`, `GATE_GUARD`, `STORE_MANAGER`.
- `FR-AUTH-005`: System shall issue secure Firebase ID tokens with custom claims encoding user roles.

### Shopping Session Management (FR-SESSION)
- `FR-SESSION-001`: System shall create a uniquely identified shopping session document upon user request (`SE-XXXXXX-AU`).
- `FR-SESSION-002`: System shall restrict customer accounts to at most one concurrently active session.
- `FR-SESSION-003`: System shall allow customers to cancel an active session if no payment has been made.
- `FR-SESSION-004`: System shall automatically flag and expire idle sessions exceeding 90 minutes.

### Product Catalog & Scanning (FR-PRODUCT)
- `FR-PRODUCT-001`: System shall scan standard linear and 2D barcodes (EAN-13, UPC-A, Code-128, QR) via mobile camera.
- `FR-PRODUCT-002`: System shall provide an on-screen numeric keypad for manual barcode entry.
- `FR-PRODUCT-003`: System shall fetch product title, price, category, stock availability, and image from Firestore within 800ms.
- `FR-PRODUCT-004`: System shall display a clear error message if an unlisted or deactivated barcode is scanned.

### Shopping Cart (FR-CART)
- `FR-CART-001`: System shall add scanned items to the active session cart with default quantity 1.
- `FR-CART-002`: System shall allow customers to increase, decrease, or remove cart items.
- `FR-CART-003`: System shall dynamically recalculate subtotal, taxes, and final payable amount upon every quantity modification.
- `FR-CART-004`: System shall persist cart contents in local device storage to survive network drops or app reboots.
- `FR-CART-005`: System shall support an optional customer notes field per cart item.

### Checkout & Payments (FR-PAYMENT)
- `FR-PAYMENT-001`: System shall lock the cart and freeze item prices at checkout initiation.
- `FR-PAYMENT-002`: System shall support JazzCash Mobile Account integration via backend merchant API.
- `FR-PAYMENT-003`: System shall support EasyPaisa Mobile Account integration via backend merchant API.
- `FR-PAYMENT-004`: System shall support Debit/Credit Card webview checkout simulation.
- `FR-PAYMENT-005`: System shall generate a 10-minute time-bound 4-digit OTP for cash checkout.
- `FR-PAYMENT-006`: System shall invalidate cash OTPs after 3 failed attempts or expiration.

### Cashier Counter Operations (FR-CASHIER)
- `FR-CASHIER-001`: Cashier terminal shall allow searching sessions by Session ID or Cash OTP.
- `FR-CASHIER-002`: Cashier terminal shall display the session's itemized summary, payable amount, and customer ID.
- `FR-CASHIER-003`: Cashier terminal shall provide a one-click "Paid" button updating session status to `PAID`.
- `FR-CASHIER-004`: Cashier terminal shall record the verifying cashier's UID and timestamp into the session audit log.

### QR Receipt & Exit Verification (FR-RECEIPT & FR-GATE)
- `FR-RECEIPT-001`: System shall generate an encrypted, single-use QR receipt immediately upon payment confirmation.
- `FR-RECEIPT-002`: QR payload shall encode session ID, payment hash, timestamp, and an HMAC-SHA256 signature.
- `FR-GATE-001`: Gate Guard terminal shall decode receipt QR codes and validate cryptographic authenticity.
- `FR-GATE-002`: Gate Guard terminal shall display a green PAID slip with item details for valid sessions.
- `FR-GATE-003`: Gate Guard terminal shall trigger an intense red warning slip and audible tone for unpaid or tampered receipts.
- `FR-GATE-004`: Gate Guard terminal shall provide an "Approve Exit" button that permanently redeems the token and closes the session.

### Store Management & Analytics (FR-ADMIN)
- `FR-ADMIN-001`: Manager dashboard shall stream active customer count, active sessions, and completed transactions in real time.
- `FR-ADMIN-002`: Manager dashboard shall report revenue breakdown by payment method.
- `FR-ADMIN-003`: Manager dashboard shall display staff activity logs (cashier verifications and guard clearances).
- `FR-ADMIN-004`: Manager dashboard shall log all security exception events (unpaid exits, failed OTPs).

---

## 18. Non-Functional Requirements

### 18.1 Performance (NFR-PERF)
- `NFR-PERF-001`: Barcode scanning decode latency shall not exceed **800ms** under normal indoor retail lighting (300+ lux).
- `NFR-PERF-002`: REST API response times for cart and product operations shall not exceed **500ms** at 95th percentile under standard network conditions.
- `NFR-PERF-003`: Cloud Firestore snapshot synchronization latency shall not exceed **1.2s** across active devices.

### 18.2 Reliability & Availability (NFR-REL)
- `NFR-REL-001`: System backend services shall maintain **99.5% uptime** during operational store hours.
- `NFR-REL-002`: Cart state must survive sudden app process termination via local cache persistence.

### 18.3 Security (NFR-SEC)
- `NFR-SEC-001`: All external client-server communication must occur strictly over **TLS 1.3 / HTTPS**.
- `NFR-SEC-002`: Passwords must be hashed using industry-standard adaptive algorithms managed by Firebase Authentication.
- `NFR-SEC-003`: QR receipt tokens must be signed server-side using HMAC-SHA256; clients must never possess signing keys.
- `NFR-SEC-004`: Role-based route guardrails must be mirrored by strict backend authorization and Firestore security rules.

### 18.4 Usability (NFR-USE)
- `NFR-USE-001`: Mobile UI touch targets must adhere to a minimum dimension of **48x48 logical pixels**.
- `NFR-USE-002`: Color contrast ratio between text and background must meet WCAG 2.1 AA standard (minimum 4.5:1).

### 18.5 Maintainability & Scalability (NFR-MAINT)
- `NFR-MAINT-001`: Mobile application code must follow a Feature-First Clean Architecture structure.
- `NFR-MAINT-002`: Backend API must adhere to RESTful conventions with semantic HTTP status codes and versioned routing (`/api/v1`).

---

## 19. Assumptions and Dependencies
1. **Customer Smartphone Availability**: Customers possess Android (API level 28+) or iOS smartphones equipped with functioning autofocus cameras and active internet connectivity (Wi-Fi or cellular).
2. **Standard Product Barcodes**: Store merchandise displays standard, readable retail barcodes (EAN-13, UPC, Code-128).
3. **In-Store Internet Access**: The retail facility provides dependable in-store Wi-Fi to eliminate cellular blind spots in supermarket basements.
4. **Third-Party Payment Sandbox**: Merchant test credentials for JazzCash and EasyPaisa APIs remain accessible for academic simulation.

---

## 20. Constraints and Limitations
1. **Academic Prototype Scope**: Project is developed within the parameters of a university Final Year Project (FYP-I & FYP-II).
2. **Single-Store Simulation**: Architecture is optimized for a single retail facility; multi-store enterprise synchronization is not included.
3. **Absence of Hardware Sensors**: System does not integrate smart-cart weight sensors, electronic shelf labels, or automated exit turnstile gates.
4. **Network Dependency**: While cart caching handles transient disconnects, final payment and gate verification strictly require an active internet connection.

---

## 21. In-Scope Features
- Cross-platform Customer Mobile App (Flutter).
- Barcode scanning with smartphone camera (`mobile_scanner`) and manual numeric input fallback.
- Dynamic cart calculation and Cloud Firestore real-time synchronization.
- Dual checkout workflows: Online Gateway simulation (JazzCash/EasyPaisa) and Cash at Counter (OTP verification).
- Responsive Cashier Workstation interface for cash verification.
- Handheld Gate Guard Verification interface with QR validation and PAID/UNPAID slips.
- Store Manager Dashboard for operational metrics and floor monitoring.
- Role-Based Access Control and cryptographic receipt security.

---

## 22. Out-of-Scope Features
- Computer vision / AI-based barcode-less object recognition.
- RFID tagging and RFID tunnel readers.
- Weight sensor scales for produce (fruits/vegetables sold by weight).
- Integration with proprietary legacy ERPs (SAP, Oracle Retail) or commercial POS hardware.
- Biometric user authentication (fingerprint/facial gate scanning).
- Multi-branch retail chain management.

---

## 23. Optional Features (Backlog / Time-Permitting)
- Thermal receipt printing integration at exit gate or cashier desk.
- Push notifications for payment receipts via Firebase Cloud Messaging (FCM).
- Bilingual localization (Urdu and English language toggle).
- Export of transaction reports in PDF/CSV format for store accounting.
- Basic product recommendation engine based on current cart categories.

---

## 24. Future Enhancements
- Integration of computer vision microservice for automated cart verification.
- Proximity-based Bluetooth Low Energy (BLE) beacon detection for automatic store entry and exit.
- Smart weighing scale Bluetooth bridge for self-weighing bulk produce.
- Merchant wallet integration with State Bank of Pakistan's Raast instant payment system.

---

## 25. Success Criteria
1. Delivery of a fully operational end-to-end prototype simulating store entry, scanning, payment, and exit verification.
2. Demonstration of successful barcode detection across 15+ varied retail grocery items with latency < 800ms.
3. Successful completion of both payment paths: direct mobile gateway callback and cashier OTP cash clearance.
4. Immediate detection and rejection of manipulated or reused QR receipt tokens at the gate terminal.
5. Successful simulation of 50 concurrent shopping sessions with sub-second database synchronization.

---

## 26. Acceptance Criteria
- **AC-AUTH-01**: User can successfully register, log in, and receive a JWT containing their authorized role claim.
- **AC-SCAN-01**: Pointing the camera at a valid EAN-13 barcode retrieves the product name and price within 800ms.
- **AC-CART-01**: Modifying item quantity reflects immediately in the cart subtotal and updates Firestore session document.
- **AC-PAY-01**: Completing an online payment updates the session status to `PAID` within 2 seconds.
- **AC-CASH-01**: Cashier entering the valid Session ID / OTP and tapping "Paid" immediately triggers the receipt on the customer's phone.
- **AC-GATE-01**: Scanning a valid paid receipt displays a green PAID slip; scanning an unpaid receipt displays a prominent red alert slip.
- **AC-GATE-02**: Attempting to scan an already-cleared receipt displays `ALREADY_EXITED` and flags a duplicate exit attempt.

---

## 27. Risks and Mitigation Strategies

| Risk ID | Risk Description | Likelihood | Impact | Mitigation Strategy |
|---|---|---|---|---|
| **RSK-01** | Cellular network drops inside supermarket basements | High | High | Require retail store Wi-Fi; implement robust Flutter offline SQLite/Hive cart caching for transient drops. |
| **RSK-02** | Poor scanning performance on crinkled or low-quality barcodes | High | Medium | Provide instant one-tap manual numeric barcode entry keypad in viewfinder. |
| **RSK-03** | Third-party payment gateway API sandbox downtime or rejection | Medium | High | Construct high-fidelity mock gateway adapter mimicking JazzCash/EasyPaisa IPN callbacks for demo reliability. |
| **RSK-04** | Receipt screenshot fraud and unauthorized customer exits | High | High | Implement cryptographic single-use HMAC tokens. Gate guard terminal immediately invalidates token upon clearance. |
| **RSK-05** | Retail shrinkage (unscanned items concealed in shopping cart) | High | High | Item count and full product list displayed prominently on gate guard slip for quick 10-second visual spot-checking. |

---

## 28. Open Questions and Project Decisions

| # | Question / Ambiguity Topic | Description | Impact & Recommendation | Status |
|---|---|---|---|---|
| **1** | **Cash Payment Terminology** | UI mockup `Payment Method.png` labels cash as **"Cash on Delivery"**, which is eCommerce terminology. | **Impact**: Confusing to retail in-store shoppers.<br>**Recommendation**: Rename label in UI and codebase to **"Cash at Counter"** or **"Pay Cash to Cashier"**. | `[TO-BE-CONFIRMED]` |
| **2** | **Cashier Verification Mode** | Proposal specifies 4-digit OTP; Cashier UI mockup shows Session ID input. | **Impact**: Workflow divergence between proposal and UI.<br>**Recommendation**: Support both: Cashier enters Session ID to view details, or enters 4-digit OTP for instant 1-step verification. | `[TO-BE-CONFIRMED]` |
| **3** | **Exit Gate Scanning Direction** | Proposal says Gate Guard scans customer QR; `Ending Greeting.png` has button `[Scan Exit Gate Qr]`. | **Impact**: Reverses hardware requirement (Customer camera vs. Guard scanner).<br>**Recommendation**: Standardize on **Gate Guard scans Customer Phone** (eliminates expensive fixed gate scanner hardware). | `[TO-BE-CONFIRMED]` |
| **4** | **Staff Interfaces Platform** | Cashier and Guard interfaces can be built inside Flutter app or as separate Web apps. | **Impact**: Build complexity and deployment overhead.<br>**Recommendation**: Build Cashier and Guard as role-gated views inside the **same Flutter cross-platform project** (runs on Android tablets, desktop, and web). | `[TO-BE-CONFIRMED]` |
| **5** | **Manager Dashboard UI** | No manager dashboard screens were supplied in the UI mockup folder. | **Impact**: Missing interface for evaluation.<br>**Recommendation**: Build a clean responsive web dashboard using Flutter Web or React displaying real-time Firestore metrics. | `[TO-BE-CONFIRMED]` |

---
*End of PRD.md*
