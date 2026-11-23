# Feature Tickets & Development Backlog
## Scan&Go: Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector

---

## 1. Backlog Overview & Epics Index

This backlog decomposes the complete Scan&Go platform into actionable, testable development units organized across **19 Epics**:

- **EPIC-01: Project Setup and Foundation** (SG-001 to SG-004)
- **EPIC-02: Authentication and User Management** (SG-005 to SG-008)
- **EPIC-03: Role-Based Access Control (RBAC)** (SG-009 to SG-011)
- **EPIC-04: Product Catalog & Inventory** (SG-012 to SG-015)
- **EPIC-05: Customer Mobile Application Foundation** (SG-016 to SG-019)
- **EPIC-06: Shopping Session Management** (SG-020 to SG-023)
- **EPIC-07: Barcode Scanning Engine** (SG-024 to SG-027)
- **EPIC-08: Shopping Cart & Price Computation** (SG-028 to SG-031)
- **EPIC-09: Checkout Engine & Validation** (SG-032 to SG-034)
- **EPIC-10: Online Payment Gateways** (SG-035 to SG-038)
- **EPIC-11: Cash OTP Verification Workflow** (SG-039 to SG-043)
- **EPIC-12: Cryptographic QR Receipt Generation** (SG-044 to SG-047)
- **EPIC-13: Cashier Workstation Interface** (SG-048 to SG-051)
- **EPIC-14: Gate Guard Verification Interface** (SG-052 to SG-056)
- **EPIC-15: Store Manager Operations Dashboard** (SG-057 to SG-060)
- **EPIC-16: Real-Time Synchronization Engine** (SG-061 to SG-063)
- **EPIC-17: Audit Logging & Security Monitoring** (SG-064 to SG-066)
- **EPIC-18: Quality Assurance & Load Testing** (SG-067 to SG-070)
- **EPIC-19: Deployment, CI/CD & Final Delivery** (SG-071 to SG-074)

---

## 2. Master Feature Tickets Specification

### EPIC-01: Project Setup and Foundation

#### SG-001: Backend Monolith Initialization
- **Epic**: EPIC-01
- **Feature Name**: Initialize Node.js/Express Project with Clean Architecture
- **Description**: Setup Node.js LTS v20.x project with Express.js, environment variables (`dotenv`), Winston logger, standardized API response mappers, and base health check route (`/api/v1/health`).
- **Business Value**: Establishes reliable server baseline for all subsequent backend tickets.
- **User Story**: As a developer, I need a standardized Node.js backend skeleton to implement REST APIs cleanly.
- **Priority**: P0 | **Component**: Backend | **Dependencies**: None
- **Complexity**: S | **Status**: Completed
- **Implementation Steps**:
  1. Initialize `package.json` with Express, dotenv, cors, helmet, morgan, winston.
  2. Implement `src/app.js` and `server.js`.
  3. Configure route structure `/api/v1` and error handling middleware.
- **Acceptance Criteria**: `GET /api/v1/health` returns `{"status": "ok", "uptime": ...}` with status 200.
- **Testing Requirements**: Supertest unit test validating health check response.

#### SG-002: Firebase Project & Admin SDK Provisioning
- **Epic**: EPIC-01
- **Feature Name**: Configure Firebase Project, Authentication & Firestore
- **Description**: Initialize Firebase cloud project, configure Firestore NoSQL database in region `asia-south1`, enable Firebase Auth providers, and initialize `firebase-admin` in the Node.js backend.
- **Business Value**: Provides core identity and persistent storage capabilities.
- **User Story**: As an architect, I need Firebase provisioned to support authentication and real-time database synchronization.
- **Priority**: P0 | **Component**: Database / Backend | **Dependencies**: SG-001
- **Complexity**: S | **Status**: Completed
- **Implementation Steps**:
  1. Download service account JSON securely into local dev environment.
  2. Implement `src/config/firebase.js` initializing `admin.initializeApp()`.
  3. Validate connection with test Firestore write and read.
- **Acceptance Criteria**: Server boots successfully and connects to Cloud Firestore without credentials errors.
- **Testing Requirements**: Integration test verifying connection to Firestore test collection.

#### SG-003: Flutter Project Architecture Setup
- **Epic**: EPIC-01
- **Feature Name**: Scaffold Multi-Platform Flutter Project with Design System
- **Description**: Configure existing Flutter project with Clean Architecture folder hierarchy, install `flutter_bloc`, `dio`, `google_fonts`, configure Navy Blue theme (`#1B365D`), and setup global routing.
- **Business Value**: Provides unified mobile and web frontend foundation for all roles.
- **User Story**: As a frontend developer, I need a structured Flutter repository with established themes and networking to build screens rapidly.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: None
- **Complexity**: M | **Status**: Completed
- **Implementation Steps**:
  1. Add dependencies to `pubspec.yaml` (`flutter_bloc`, `dio`, `shared_preferences`).
  2. Setup `lib/core/theme/app_theme.dart` with color palette and Poppins typography.
  3. Create standard reusable widgets (PrimaryButton, CustomTextField).
- **Acceptance Criteria**: App compiles without warnings and displays themed splash container.
- **Testing Requirements**: Flutter widget test verifying `AppTheme` application.

#### SG-004: Version Control & CI Workflow
- **Epic**: EPIC-01
- **Feature Name**: Establish GitHub Repository, Branch Policies & Linter CI
- **Description**: Setup Git repository with `main` and `dev` branches, configure `.gitignore` for Flutter/Node, and add GitHub Actions workflow for automated Dart and JavaScript linting.
- **Business Value**: Guarantees code quality, prevents secret leakage, and simplifies team collaboration.
- **Priority**: P1 | **Component**: Tooling | **Dependencies**: SG-001, SG-003
- **Complexity**: S | **Status**: Completed

---

### EPIC-02: Authentication and User Management

#### SG-005: Customer Registration & Login Backend APIs
- **Epic**: EPIC-02
- **Feature Name**: User Registration & Profile Initialization Endpoint
- **Description**: Create endpoint `POST /api/v1/auth/register-profile` that consumes authenticated Firebase UID, validates user metadata (Full Name, Phone Number, Role), and persists profile to Firestore `users` collection.
- **Business Value**: Onboards customers and establishes role binding.
- **User Story**: As a new customer, I want to create an account so I can start shopping.
- **Priority**: P0 | **Component**: Backend / Database | **Dependencies**: SG-002
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Valid payload creates document in `/users/{uid}` with default role `CUSTOMER`.
- **Testing Requirements**: Postman integration test asserting 201 Created and schema conformity.

#### SG-006: Customer Auth Screens (Flutter)
- **Epic**: EPIC-02
- **Feature Name**: Implement Login, Sign Up, and Password Reset Screens
- **Description**: Build mobile UI for `login.png`, `login-7.png`, `login-3.png`, and `login-5.png` with form validation and BLoC state management connected to Firebase Auth.
- **Business Value**: Customer onboarding interface matching supplied Figma mockups.
- **User Story**: As a customer, I want to log in using my email and password with error feedback.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-003, SG-005
- **Complexity**: L | **Status**: Completed
- **Acceptance Criteria**: User can successfully register and log into the application; errors trigger intuitive snackbars.
- **Testing Requirements**: Widget test checking form validation errors on invalid email and short password.

#### SG-007: Social Authentication (Google Sign-In)
- **Epic**: EPIC-02
- **Feature Name**: Google OAuth Integration on Mobile
- **Description**: Configure `google_sign_in` package to allow one-tap Google login on the Sign In screen.
- **Priority**: P1 | **Component**: Flutter | **Dependencies**: SG-006
- **Complexity**: M | **Status**: Completed

#### SG-008: Staff User Seeding & Role Assignment
- **Epic**: EPIC-02
- **Feature Name**: Administrative CLI Script for Staff Seeding
- **Description**: Build Node.js CLI script `scripts/seedStaff.js` to create Cashier, Gate Guard, and Manager accounts with verified custom role claims.
- **Priority**: P0 | **Component**: Backend / Security | **Dependencies**: SG-002
- **Complexity**: S | **Status**: Completed

---

### EPIC-03: Role-Based Access Control (RBAC)

#### SG-009: Firebase ID Token Verification Middleware
- **Epic**: EPIC-03
- **Feature Name**: Implement `verifyAuth` Middleware
- **Description**: Create Express middleware validating incoming `Authorization: Bearer <token>` against Firebase Admin SDK and attaching `req.user` to request context.
- **Priority**: P0 | **Component**: Backend / Security | **Dependencies**: SG-002
- **Complexity**: S | **Status**: Completed
- **Acceptance Criteria**: Requests with invalid or missing tokens return `401 Unauthorized`.

#### SG-010: Role Verification Middleware (`requireRole`)
- **Epic**: EPIC-03
- **Feature Name**: Implement Role Guard Middleware
- **Description**: Create Express middleware accepting allowed role arrays (e.g. `['CASHIER', 'STORE_MANAGER']`) and verifying `req.user.role`.
- **Priority**: P0 | **Component**: Backend / Security | **Dependencies**: SG-009
- **Complexity**: S | **Status**: Completed
- **Acceptance Criteria**: Authenticated user with role `CUSTOMER` calling staff endpoint receives `403 Forbidden`.

#### SG-011: Declarative Cloud Firestore Security Rules
- **Epic**: EPIC-03
- **Feature Name**: Author & Deploy Firestore Security Rules
- **Description**: Deploy production Firestore rules matching Section 9 of `SECURITY_AND_ACCESS.md`, enforcing document-level ownership and role restrictions.
- **Priority**: P0 | **Component**: Database / Security | **Dependencies**: SG-002
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Firestore Emulator test suite verifies unauthenticated writes are denied.

---

### EPIC-04: Product Catalog & Inventory

#### SG-012: Product Data Seeding & Schema Setup
- **Epic**: EPIC-04
- **Feature Name**: Seed Retail Product Catalog in Firestore
- **Description**: Create seed script populating 20+ Pakistani retail grocery items with realistic barcodes (EAN-13), names, prices in PKR, and categories.
- **Priority**: P0 | **Component**: Database | **Dependencies**: SG-002
- **Complexity**: S | **Status**: Completed

#### SG-013: Product Barcode Lookup Endpoint
- **Epic**: EPIC-04
- **Feature Name**: Implement `GET /api/v1/products/:barcode`
- **Description**: Build high-performance lookup endpoint fetching product metadata, validating `is_active == true`, and returning 404 for unrecognized barcodes.
- **Priority**: P0 | **Component**: Backend | **Dependencies**: SG-012
- **Complexity**: S | **Status**: Completed
- **Acceptance Criteria**: Valid barcode returns product JSON with latency < 100ms on server.

#### SG-014: Product Search & Category Filtering API
- **Epic**: EPIC-04
- **Feature Name**: Implement `GET /api/v1/products/search`
- **Description**: Endpoint allowing customers to search items by keyword and filter by category for in-store browsing.
- **Priority**: P1 | **Component**: Backend | **Dependencies**: SG-012
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Search queries match product name (case-insensitive) or category; returns paginated array of active products with total count; categories list endpoint available.

#### SG-015: Store Home Catalog View (Flutter)
- **Epic**: EPIC-04
- **Feature Name**: Build Mobile Home Screen (`Home.png`)
- **Description**: Implement Happy Mart header, promotional banner carousel, 6 category cards, and product grid matching `UI/Mobile/Home.png`.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-003, SG-014
- **Complexity**: L | **Status**: Completed
- **Acceptance Criteria**: Renders Happy Mart header with Sector F-7 Islamabad location badge, interactive search bar, promotional banner carousel with dot indicators, scrollable category selector chips, and 2-column PKR product card grid with quick-add actions and pull-to-refresh.

---

### EPIC-05: Customer Mobile Application Foundation

#### SG-016: Customer Main Navigation Shell
- **Epic**: EPIC-05
- **Feature Name**: Implement Bottom Navigation Bar with Center Floating Button
- **Description**: Build custom bottom bar with Home, Messages, Start Session (elevated center button), Cart, and Profile tabs.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-003
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: 5-destination bottom navigation architecture with persistent IndexedStack state, center elevated notched FAB with QR scanner icon, unread message & cart badges, and session start bottom sheet confirmation.

#### SG-017: Customer Profile & History View
- **Epic**: EPIC-05
- **Feature Name**: Build Customer Profile Screen
- **Description**: Display user details, saved payment methods, and historical completed shopping receipts.
- **Priority**: P2 | **Component**: Flutter | **Dependencies**: SG-016
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Implements Profile, Receipts history, and Saved Payment tabs; digital thermal receipt detail modal with FBR GST math; logout confirmation dialog integrated with AuthBloc.

---

### EPIC-06: Shopping Session Management

#### SG-018: Start Shopping Session Backend Endpoint
- **Epic**: EPIC-06
- **Feature Name**: Implement `POST /api/v1/sessions/start`
- **Description**: Validates that customer has no existing active session; creates new document in `shopping_sessions` with ID format `SE-XXXXXX-AU` and status `ACTIVE`.
- **Priority**: P0 | **Component**: Backend / Database | **Dependencies**: SG-009
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Successfully returns 201 with generated session document. Rejects second session with 409 Conflict.

#### SG-019: Session Lifecycle & Inactivity Sweeper
- **Epic**: EPIC-06
- **Feature Name**: Session Timeout & Cancellation Engine
- **Description**: Endpoint `POST /api/v1/sessions/:id/cancel` and scheduled task marking sessions idle > 90 minutes as `ABANDONED`.
- **Priority**: P1 | **Component**: Backend | **Dependencies**: SG-018
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Cancellation endpoint sets CANCELLED status with audit metadata; rejects cancellation on PAID/EXIT_CLEARED sessions; flags HIGH_VALUE_CART_CANCEL when cart exceeds PKR 10,000; inactivity sweeper automatically marks idle sessions > 90 minutes as ABANDONED.

#### SG-020: Session Start Modal & Home State (Flutter)
- **Epic**: EPIC-06
- **Feature Name**: Implement `Session Pop-Up.png` and `Session Start.png`
- **Description**: Tap on center navigation button launches confirmation pop-up; on confirmation, initializes session and routes to empty cart session screen.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-016, SG-018
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Tapping center navigation FAB opens Session Pop-Up (CUST-06); confirmation calls session service, sets active state, and navigates to Session Start screen (CUST-07) displaying session ID card, "Ready to Shop" scan trigger, empty cart graphic, and cancel/end session alert dialog.

---

### EPIC-07: Barcode Scanning Engine

#### SG-021: Camera Viewfinder with Hardware Acceleration
- **Epic**: EPIC-07
- **Feature Name**: Integrate `mobile_scanner` in Scan View (`Scan.png`)
- **Description**: Build full-screen camera viewfinder with blue reticle overlay, torch toggle, and scan debounce logic (1.5-second cooldown).
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-003
- **Complexity**: L | **Status**: Completed
- **Acceptance Criteria**: Hardware-accelerated camera viewfinder built with mobile_scanner 7.5.0, animated blue reticle overlay and laser line, flashlight torch toggle, camera switcher, Close button, manual entry trigger, 1.5-second debounce cooldown, and haptic feedback.

#### SG-022: Manual Barcode Entry Fallback (Flutter)
- **Epic**: EPIC-07
- **Feature Name**: Implement Manual Keypad Modal (`Scan manually.png`)
- **Description**: Tap on "Enter Manually" opens custom bottom-docked numeric keypad allowing digit entry and submission.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-021
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Custom touch numeric keypad (`NumericKeypad`) with digits 0-9, Clear (C), and Backspace (⌫); `ManualBarcodeSheet` modal matching CUST-09 with barcode display box, EAN-13 dynamic digit counter and validation badge, keypad, and submit action; wired into `ScanScreen` for seamless camera scanner fallback.

#### SG-023: Product Lookup & Add Modal Transition
- **Epic**: EPIC-07
- **Feature Name**: Connect Scanner to Product API & Launch Add Modal
- **Description**: Successful decode triggers `GET /api/v1/products/:barcode` and opens `Cart.png` modal populated with product image, title, and price.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-013, SG-021
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Seamless transition from camera scanner decode or manual keypad entry to product lookup; asynchronous loading overlay; `AddToCartSheet` bottom modal matching CUST-10 (`Cart.png`, `Cart-1.png`, `Cart-2.png`) with product hero image, category pill, name, barcode, in-stock badge, unit price, quantity stepper with dynamic price math, optional notes field, and primary Add to Cart trigger; graceful fallback with Product Not Found alert dialog for unregistered barcodes. **EPIC-07 is 100% Complete.**

---

### EPIC-08: Shopping Cart & Price Computation

#### SG-024: Add Item to Session Cart Endpoint
- **Epic**: EPIC-08
- **Feature Name**: Implement `POST /api/v1/sessions/:id/items`
- **Description**: Server retrieves authoritative item price from `products`, appends item to session array, recalculates subtotal, tax, and total.
- **Priority**: P0 | **Component**: Backend | **Dependencies**: SG-018
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Implemented `POST /api/v1/sessions/:id/items` requiring JWT authentication and CUSTOMER role; validates customer session ownership (403); enforces cart immutability on non-ACTIVE / locked sessions (400 CART_IMMUTABLE per BR-03); retrieves authoritative price from `products` catalog (BR-02); checks inventory stock limits; merges duplicate barcode entries by incrementing quantity; calculates line totals, subtotal, 18% FBR GST tax, and total amount server-side; verified via 13 automated test cases in `tests/sessionCart.test.js`.

#### SG-025: Modify Item Quantity & Remove Endpoint
- **Epic**: EPIC-08
- **Feature Name**: Implement `PATCH /api/v1/sessions/:id/items/:barcode`
- **Description**: Handles quantity increments (`+1`), decrements (`-1`), or full removal (`quantity: 0`); recalculates totals.
- **Priority**: P0 | **Component**: Backend | **Dependencies**: SG-024
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Implemented `PATCH /api/v1/sessions/:id/items/:barcode` and convenience `DELETE /api/v1/sessions/:id/items/:barcode`; enforces customer session ownership (403); validates item presence in cart (404 ITEM_NOT_IN_CART); supports delta changes (`+1`, `-1`), absolute quantity updates, and removal on `quantity: 0`; checks inventory stock limits (400 INSUFFICIENT_STOCK); enforces Cart Immutability on non-ACTIVE / locked sessions (400 CART_IMMUTABLE per BR-03); recalculates subtotal, 18% FBR GST, and total amount server-side; verified via 12 automated test cases in `tests/sessionCartUpdate.test.js`.

#### SG-026: Add to Cart & Session Item View (Flutter)
- **Epic**: EPIC-08
- **Feature Name**: Implement `Cart.png`, `Add to Cart.png`, and `Cart with item.png`
- **Description**: Implement quantity stepper, notes input, animated "Added to Cart" checkmark, and session summary card with item count and subtotal.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-024
- **Complexity**: L | **Status**: Completed
- **Acceptance Criteria**: Enhanced `SessionItemModel` with category, notes, tax rate, and unit; extended `SessionRepository` and `DefaultSessionRepository` with `addItemToCart` and `updateItemQuantity` supporting real HTTP requests and high-fidelity fallback; integrated `SessionAddItemRequested` and `SessionUpdateItemQuantityRequested` events in `SessionBloc`; created `AddToCartConfirmationDialog` matching Screen CUST-11 (`Add to Cart.png`) with centered navy circular checkmark, product name & quantity subtitle, and auto-dismiss timer; enhanced `SessionScreen` matching Screen CUST-12 (`Cart with item.png`) to display live Cart Summary Card (item count badge, subtotal, 18% FBR GST, total PKR, and `[View Cart (N)]` action button) when cart is non-empty; verified via 5 automated unit and widget tests in `test/session_cart_view_test.dart` and 62/62 passing full Flutter test suite with 0 lint errors.

#### SG-027: Shopping Cart Review & Clear Cart (Flutter)
- **Epic**: EPIC-08
- **Feature Name**: Implement `Checkout.png` Basket Screen
- **Description**: Itemized basket list with thumbnails, quantity steppers, item delete `(X)` icon, Clear Cart button, and Checkout action.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-025, SG-026
- **Complexity**: L | **Status**: Completed
- **Acceptance Criteria**: Implemented backend `DELETE /api/v1/sessions/:id/items` and service method `clearCart()` to empty items and zero totals while preserving session lifecycle boundaries (verified via backend Test 13); added `clearCart` in `SessionRepository`, `SessionClearCartRequested` event in `SessionEvent`, and state handler in `SessionBloc`; built `CartReviewScreen` matching Screen CUST-13 (`Checkout.png`, `Checkout-1.png` to `-4.png`) featuring product thumbnail cards, bold titles, unit prices, quantity stepper controls (`[-] [qty] [+]`), item removal `(X)` icon with confirmation dialog, order summary card with 18% FBR GST computation, `[Clear Cart]` action with confirmation alert, `[End Session]` action with cancellation prompt, empty cart view with scan trigger, and sticky bottom bar with `[Checkout (PKR {total})]` CTA; verified via 9 automated tests in `test/cart_review_screen_test.dart` and 71/71 passing full Flutter test suite with 0 analyzer issues. **EPIC-08 is 100% Complete.**

---

### EPIC-09: Checkout Engine & Validation

#### SG-028: Server-Side Cart Freeze & Validation Endpoint
- **Epic**: EPIC-09
- **Feature Name**: Implement `POST /api/v1/checkout/validate`
- **Description**: Validates stock availability for all cart items, freezes prices, transitions session to `PENDING_PAYMENT`.
- **Priority**: P0 | **Component**: Backend | **Dependencies**: SG-025
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Implemented `POST /api/v1/checkout/validate` requiring JWT authentication and CUSTOMER role; validates customer session ownership (403); rejects empty carts (400 CART_EMPTY); verifies live inventory stock counts for all items (400 INSUFFICIENT_STOCK) and excludes inactive items (400 PRODUCT_INACTIVE); refreshes authoritative pricing from `products` catalog and recalculates 18% FBR GST; freezes cart prices and atomically updates session to `PENDING_PAYMENT` with `is_locked: true` and `frozen_at` timestamp; enforces BR-03 Cart Immutability on frozen sessions (rejecting subsequent additions, updates, and removals); persists `CHECKOUT_INIT` audit log in `/audit_logs`; provides idempotent response on repeated checkout validation; verified via 12 automated test cases in `tests/checkoutValidate.test.js` and all 15 backend test suites passing.

#### SG-029: Pre-Payment Thermal Bill Slip View (Flutter)
- **Epic**: EPIC-09
- **Feature Name**: Implement Pre-Payment Slip (`Receipt.png`)
- **Description**: Render itemized paper-style bill slip showing Happy Mart header, item table, and dual payment CTAs: `[Online Pay]` and `[Hand Cash]`.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-028
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Built `PrePaymentReceiptScreen` matching Screen CUST-15 (`Receipt.png`, `Receipt-1.png`, `-2.png`) featuring Happy Mart store branding header (`Sector F-7 Markaz, Islamabad`, `Phone: +92 51 111 222 333`, `STRN: 3277876123456 | NTN: 8934521-7`, `POS-ISB-001`); UNPAID status badge; itemized table with barcodes, quantity, unit price, and line totals; financial breakdown calculating Subtotal, 18% FBR GST, and prominent Grand Total in PKR; simulated barcode graphic and FBR audit notice; dual payment pathway CTAs `[Online Pay]` (Primary Navy `#1B365D`) routing to SG-030 payment chooser and `[Hand Cash]` (Secondary Navy Outlined) triggering cash counter workflow dialog; integrated `validateAndFreezeCart` repository method and `SessionCheckoutValidateRequested` event in `SessionBloc`; wired `CartReviewScreen` checkout button to push `PrePaymentReceiptScreen`; verified via 11 automated unit and widget tests in `test/pre_payment_receipt_screen_test.dart` and 82/82 passing full Flutter test suite with 0 analyzer issues. **EPIC-09 is 100% Complete.**

---

### EPIC-10: Online Payment Gateways

#### SG-030: Payment Method Chooser (Flutter)
- **Epic**: EPIC-10
- **Feature Name**: Implement `Payment Method.png` Screen
- **Description**: Radio-selection list supporting Saved JazzCash, Credit/Debit Card, EasyPaisa, HBL Bank, and Cash at Counter.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-029
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Built `PaymentMethodScreen` matching Screen CUST-16 (`Payment Method.png`, `Payment Method-1.png` to `-5.png`) featuring "Select Payment Method" header, secure checkout encryption badge, session summary banner (`SE-XXXXXX-AU` and PKR total due), Saved Payment Method card (JazzCash `0322 •••• 141` default wallet), interactive radio-selection list for all 5 payment channels (Saved JazzCash, Credit/Debit Card, EasyPaisa Mobile Account, HBL / 1Link Direct, and Cash at Counter), channel-specific contextual input forms with validation (wallet phone numbers, card details with CVV and expiry, bank account reference, Cash OTP counter instructions), Order Summary breakdown card calculating Subtotal, 18% FBR GST, free gateway fee, and PKR Total Amount, sticky bottom `[Activate & Pay (PKR {total})]` CTA bar, and seamless navigation from `PrePaymentReceiptScreen`; verified via 10 automated unit and widget tests in `test/payment_method_screen_test.dart` and 92/92 passing full Flutter test suite with 0 analyzer issues.

#### SG-031: JazzCash / EasyPaisa API Integration
- **Epic**: EPIC-10
- **Feature Name**: Implement Mobile Wallet Direct Debit Endpoints
- **Description**: Initiate wallet charge request via backend merchant API; handle asynchronous IPN webhook callback; transition session to `PAID`.
- **Priority**: P0 | **Component**: Backend | **Dependencies**: SG-028
- **Complexity**: L | **Status**: Completed
- **Acceptance Criteria**: Implemented `POST /api/v1/payments/online/initiate`, `POST /api/v1/payments/online/webhook` (IPN callback), and `GET /api/v1/payments/status/:transaction_id`; requires JWT authentication and CUSTOMER role for initiation; enforces session ownership isolation (403), active session freeze check (400 CART_NOT_FROZEN per BR-03), non-empty cart check (400 CART_EMPTY), already-paid rejection (400 SESSION_ALREADY_PAID), and Pakistani mobile number validation (`03XXXXXXXXX`); generates unique transaction references (`TXN-JC-...` / `TXN-EP-...`) and cryptographic HMAC-SHA256 integrity signatures; persists transactions in `/transactions` and updates session with payment intent; verifies IPN webhook signatures against shared integrity secret (401 INVALID_SIGNATURE on tampering); atomically transitions session status to `PAID` with `payment_method`, `paid_at`, `transaction_id`, and `gateway_ref`; records `PAYMENT_INITIATED`, `PAYMENT_SUCCESS`, and `PAYMENT_FAILED` audit logs in `/audit_logs`; enforces idempotent duplicate webhook handling; verified via 13 automated tests in `tests/payment.test.js` and all 16 backend test suites passing.

#### SG-032: Payment Gateway Simulation Adapter
- **Epic**: EPIC-10
- **Feature Name**: Mock Payment Gateway Adapter for Academic Testing
- **Description**: Implement deterministic sandbox adapter allowing instant payment approval or simulated failure for academic demonstrations.
- **Priority**: P0 | **Component**: Backend | **Dependencies**: SG-031
- **Complexity**: S | **Status**: Completed
- **Acceptance Criteria**: Implemented deterministic sandbox adapter `backend/src/services/sandboxPaymentAdapter.js` supporting test outcomes (`SUCCESS`, `INSUFFICIENT_FUNDS`, `INVALID_PIN`, `USER_CANCELLED`, `TIMEOUT`), test magic phone number evaluation rules (e.g. `999` for insufficient funds, `888` for timeout, `777` for invalid PIN, `000` for user cancellation), simulated cryptographic HMAC-SHA256 signed IPN callbacks (`simulateWebhookCallback`), and one-step atomic settlement (`instantPay`); mounted simulation endpoints `POST /api/v1/payments/sandbox/simulate-callback` and `POST /api/v1/payments/sandbox/instant-pay` with JWT authentication and RBAC CUSTOMER guards; verified via 20 automated tests in `tests/sandboxPayment.test.js` and all 17 backend test suites passing.

---

### EPIC-11: Cash OTP Verification Workflow

#### SG-033: Cash OTP Generation Backend Endpoint
- **Epic**: EPIC-11
- **Feature Name**: Implement `POST /api/v1/payments/cash/request-otp`
- **Description**: Generates 4-digit numeric code, salts and hashes with SHA-256, stores in session document with `expires_at = Now + 10m`.
- **Priority**: P0 | **Component**: Backend / Security | **Dependencies**: SG-028
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Implemented `POST /api/v1/payments/cash/request-otp` mounted at `/api/v1/payments`; requires JWT authentication and CUSTOMER role; validates customer session ownership (403), active session freeze check (400 CART_NOT_FROZEN per BR-03), non-empty cart check (400 CART_EMPTY), and already-paid rejection (400 SESSION_ALREADY_PAID); generates cryptographically pseudo-random 4-digit numeric code (`crypto.randomInt(1000, 10000)`), computes salted SHA-256 hash using `CASH_OTP_SALT`, and stores hash, expiration (`expires_at = Now + 10m`, `expires_in_seconds = 600`), attempt tracking (`attempts: 0`, `max_attempts: 3`), and `payment_method_selected: 'CASH'` in Firestore `shopping_sessions`; strictly omits raw plaintext OTP from persistent database and server logs; records `CASH_OTP_GENERATED` audit log in `/audit_logs`; supports client regeneration; verified via 28 automated integration tests in `tests/cashOtp.test.js` and all 18 backend test suites passing.

#### SG-034: Customer Cash Checkout Screen (Flutter)
- **Epic**: EPIC-11
- **Feature Name**: Display Cash OTP and Instructions
- **Description**: Shows large 4-digit OTP, countdown timer (10:00 -> 00:00), total cash payable, and instruction to proceed to cashier.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-033
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Built `CashCheckoutScreen` (`frontend/lib/features/payment/presentation/screens/cash_checkout_screen.dart`), domain model `CashOtpModel`, and `PaymentRepository` (`DefaultPaymentRepository`); renders header with Happy Mart store branding and session ID (`SE-XXXXXX-AU`), total cash payable in PKR, hero 4-digit Cash OTP in separated numeric digit boxes, real-time 10-minute countdown timer (`MM:SS`) with dynamic alert color transitions (Green/Navy -> Amber -> Red when expired), step-by-step fast-track cashier counter instructions, action buttons (`[I Have Handed Cash to Cashier]`, `[Regenerate Code]`, `[Change Payment Method]`), and expired state alert with regenerate button; wired navigation from `PrePaymentReceiptScreen` (`[Hand Cash]`) and `PaymentMethodScreen` (`PaymentChannel.cashAtCounter`); verified via 8 automated tests in `test/cash_checkout_screen_test.dart` and 100/100 Flutter tests passing with zero analyzer warnings.

#### SG-035: Cashier OTP Verification Endpoint
- **Epic**: EPIC-11
- **Feature Name**: Implement `POST /api/v1/cashier/verify-payment`
- **Description**: Validates session ID and submitted OTP; checks expiration and attempt limits (< 3); transitions status to `PAID`.
- **Priority**: P0 | **Component**: Backend / Security | **Dependencies**: SG-033
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Implemented `POST /api/v1/cashier/verify-payment` mounted at `/api/v1/cashier`; requires JWT Bearer authentication and RBAC `CASHIER` or `STORE_MANAGER` (supervisor override) roles; enforces authentication check (401), session existence (404 SESSION_NOT_FOUND), frozen cart pre-condition (400 SESSION_NOT_PAYABLE), non-empty active cash OTP presence (400 NO_ACTIVE_CASH_OTP), physical cash tender validation against payable total (400 INSUFFICIENT_CASH_AMOUNT), 10-minute TTL expiration (400 OTP_EXPIRED), single-use redemption replay protection (400 SESSION_ALREADY_PAID / OTP_ALREADY_REDEEMED), and 3-attempt brute-force rate limit with immediate 403 `OTP_LOCKED_MAX_ATTEMPTS_EXCEEDED` and `OTP_BRUTE_FORCE` alert logging in `/audit_logs`; verifies submitted 4-digit numeric code against salted SHA-256 hash using timing-safe comparison; on verification match, atomically transitions session status to `PAID`, sets `payment_status: 'PAID'`, `payment_method: 'CASH'`, `amount_settled`, `cash_received`, `change_returned`, `cashier_uid`, and `cash_otp.is_redeemed = true`, and appends immutable `CASH_PAYMENT_VERIFIED` audit log; verified via 66 automated tests in `tests/cashierVerify.test.js` and all 19 backend test suites passing.

---

### EPIC-12: Cryptographic QR Receipt Generation

#### SG-036: HMAC-SHA256 Receipt Signing Service
- **Epic**: EPIC-12
- **Feature Name**: Server-Side QR Receipt Token Generator
- **Description**: Triggered upon session status = `PAID`; creates UUID token and HMAC-SHA256 signature containing session ID and amount; saves to Firestore.
- **Priority**: P0 | **Component**: Backend / Security | **Dependencies**: SG-031, SG-035
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Implemented `ReceiptService` (`backend/src/services/receipt.service.js`), `ReceiptController`, and mounted routes at `/api/v1/receipts` (`POST /generate`, `GET /:sessionId`, `POST /verify`); automatically triggered upon payment confirmation in both `PaymentService` (online webhooks) and `CashierService` (cash verification); generates unique UUID v4 nonce token and receipt number `${cleanId}-SE`; constructs JWS token `[HEADER].[PAYLOAD].[HMAC-SHA256 SIGNATURE]` binding `sessionId`, `receiptNo`, `token`, `paidAmount`, and timestamps; signs with server-held `QR_HMAC_SECRET` using timing-safe comparison; updates `shopping_sessions` with `receipt` sub-document (`receipt_token`, `receipt_no`, `signature`, `raw_qr_payload`, `issued_at`, `is_redeemed: false`), writes archive document to `/receipts/{receiptNo}`, and records `QR_RECEIPT_GENERATED` audit log in `/audit_logs`; provides tamper-proof verification detecting payload alterations; verified via 67 automated integration tests in `tests/receiptSigning.test.js` and all 20 backend test suites passing.

#### SG-037: Digital QR Receipt View (Flutter)
- **Epic**: EPIC-12
- **Feature Name**: Render Vector QR Receipt with `qr_flutter`
- **Description**: High-density QR code display with receipt summary and instruction to present at exit gate.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-036
- **Complexity**: M | **Status**: Completed
- **Acceptance Criteria**: Built `DigitalQrReceiptScreen` (Screen CUST-18) in `frontend/lib/features/receipt/presentation/screens/digital_qr_receipt_screen.dart`, domain model `QrReceiptModel`, and `ReceiptRepository` (`DefaultReceiptRepository`); added `qr_flutter: ^4.1.0` and renders high-density vector QR code via `QrImageView` with `QrErrorCorrectLevel.M`, Primary Navy styling, and embedded JWS HMAC-SHA256 signed payload; displays Happy Mart branding banner, PAID status badge (`StatusBadge`), receipt number (`233689-SE`), session ID (`SE-XXXXXX-AU`), payment channel, formatted date/time, grand total in bold PKR, masked UUID nonce token, and turnstile instructions ("Present this QR code to the Gate Guard at store exit"); includes expandable itemized bill breakdown showing product line-items and 18% FBR GST tax; provides action buttons `[Done / Exit Store]` and `[View Thermal Slip]`; wired default navigation from `CashCheckoutScreen`; verified via 9 automated tests in `test/digital_qr_receipt_screen_test.dart`, all 109 Flutter tests passing, and 0 analyzer warnings.

---

### EPIC-13: Cashier Workstation Interface

#### SG-038: Cashier Lookup Interface (`UI/Cashier/Home.png`)
- **Epic**: EPIC-13
- **Feature Name**: Build Cashier Session ID / OTP Search Screen
- **Description**: Responsive tablet/desktop form allowing cashier to input Session ID and retrieve cart credentials.
- **Priority**: P0 | **Component**: Flutter / Web | **Dependencies**: SG-003, SG-010
- **Complexity**: M | **Status**: Not Started

#### SG-039: Cashier Confirmation & Success Views
- **Epic**: EPIC-13
- **Feature Name**: Implement `Related Credentials.png` & `Final Status.png`
- **Description**: Displays Session ID, Amount (Rs. 2530), End Time, and "Paid" confirmation button triggering API call.
- **Priority**: P0 | **Component**: Flutter / Web | **Dependencies**: SG-035, SG-038
- **Complexity**: M | **Status**: Not Started

---

### EPIC-14: Gate Guard Verification Interface

#### SG-040: Gate Guard Live Dashboard (`UI/Gate Dashboard/Home.png`)
- **Epic**: EPIC-14
- **Feature Name**: Implement Guard Real-Time Activity Feed
- **Description**: Displays 4 KPI cards (Active Sessions, Completed Today, Alerts, Exit Time) and live Firestore stream of Paid/Pending sessions.
- **Priority**: P0 | **Component**: Flutter / Tablet | **Dependencies**: SG-003, SG-010
- **Complexity**: L | **Status**: Not Started

#### SG-041: Gate Guard QR Scanner (`UI/Gate Dashboard/Scan.png`)
- **Epic**: EPIC-14
- **Feature Name**: Guard Camera Scanner Integration
- **Description**: Reads customer QR receipt and transmits payload to `/api/v1/gate/verify-receipt`.
- **Priority**: P0 | **Component**: Flutter / Tablet | **Dependencies**: SG-040
- **Complexity**: M | **Status**: Not Started

#### SG-042: Gate Guard PAID Verification Slip (`Bill Slip.png`)
- **Epic**: EPIC-14
- **Feature Name**: Render Green Verified Exit Slip
- **Description**: Displays itemized product breakdown, "Paid via Wallet/Cash" badge, total, and "Approve Exit" button.
- **Priority**: P0 | **Component**: Flutter / Tablet | **Dependencies**: SG-041
- **Complexity**: M | **Status**: Not Started

#### SG-043: Gate Guard Security Alert Slip (`Unpaid Bill Slip.png`)
- **Epic**: EPIC-14
- **Feature Name**: Render Red UNPAID Security Alert
- **Description**: Full-screen high-contrast red alert border, loud audio warning, displaying "Unpaid" badge and denying exit.
- **Priority**: P0 | **Component**: Flutter / Tablet | **Dependencies**: SG-041
- **Complexity**: M | **Status**: Not Started

#### SG-044: Exit Clearance & Token Invalidation Endpoint
- **Epic**: EPIC-14
- **Feature Name**: Implement `POST /api/v1/gate/clear-exit`
- **Description**: Marks `receipt.is_redeemed = true` and `session.status = 'EXIT_CLEARED'`; triggers customer exit greeting.
- **Priority**: P0 | **Component**: Backend / Security | **Dependencies**: SG-042
- **Complexity**: M | **Status**: Not Started

---

### EPIC-15: Store Manager Operations Dashboard

#### SG-045: Manager Real-Time Analytics Backend Service
- **Epic**: EPIC-15
- **Feature Name**: Aggregated Floor Metrics API
- **Description**: Endpoint `GET /api/v1/manager/metrics` reporting active shoppers, hourly revenue, and fraud alerts.
- **Priority**: P1 | **Component**: Backend | **Dependencies**: SG-010
- **Complexity**: M | **Status**: Not Started

#### SG-046: Store Manager Web Interface
- **Epic**: EPIC-15
- **Feature Name**: Responsive Executive Dashboard View
- **Description**: Web-accessible dashboard visualizing live floor metrics, active sessions grid, and staff audit logs.
- **Priority**: P1 | **Component**: Flutter / Web | **Dependencies**: SG-045
- **Complexity**: L | **Status**: Not Started

---

### EPIC-16: Real-Time Synchronization Engine

#### SG-047: Customer Instant Receipt Push Listener
- **Epic**: EPIC-16
- **Feature Name**: Real-Time Firestore Snapshot Listener on Customer Session
- **Description**: Listens to session document; automatically advances screen from waiting to receipt when cashier marks paid.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-037, SG-039
- **Complexity**: M | **Status**: Not Started

#### SG-048: Guard Dashboard Auto-Updating Feed
- **Epic**: EPIC-16
- **Feature Name**: Real-Time Stream for Guard Terminal
- **Description**: Configures Firestore collection listener streaming active and paid shopping sessions into the guard list.
- **Priority**: P0 | **Component**: Flutter | **Dependencies**: SG-040
- **Complexity**: M | **Status**: Not Started

---

### EPIC-17: Audit Logging & Security Monitoring

#### SG-049: Centralized Audit Logging Service
- **Epic**: EPIC-17
- **Feature Name**: Implement Backend Audit Logger
- **Description**: Appends immutable records to `audit_logs` for session starts, payment events, cash confirmations, and exit clearances.
- **Priority**: P0 | **Component**: Backend / Database | **Dependencies**: SG-002
- **Complexity**: M | **Status**: Not Started

#### SG-050: Security Anomaly Detection
- **Epic**: EPIC-17
- **Feature Name**: Flag High-Risk Security Events
- **Description**: Triggers immediate alerts when unpaid exit attempts or duplicate QR receipt scans are detected.
- **Priority**: P1 | **Component**: Backend / Security | **Dependencies**: SG-044, SG-049
- **Complexity**: M | **Status**: Not Started

---

### EPIC-18: Quality Assurance & Load Testing

#### SG-051: End-to-End Automated Integration Test Suite
- **Epic**: EPIC-18
- **Feature Name**: Complete Checkout Workflow Integration Test
- **Description**: Automated script executing: User Register -> Start Session -> Scan 3 Items -> Checkout -> Cash OTP -> Cashier Confirm -> Guard Verify -> Clear Exit.
- **Priority**: P0 | **Component**: Testing | **Dependencies**: All Phase 1-4 Tickets
- **Complexity**: L | **Status**: Not Started

#### SG-052: Multi-User Concurrency & Load Testing
- **Epic**: EPIC-18
- **Feature Name**: 50 Concurrent Sessions Simulation (Artillery)
- **Description**: Load test simulating 50 concurrent shoppers performing scans and payments to verify sub-second Firestore response.
- **Priority**: P1 | **Component**: Testing | **Dependencies**: SG-051
- **Complexity**: M | **Status**: Not Started

---

### EPIC-19: Deployment, CI/CD & Final Delivery

#### SG-053: Backend Containerization & Cloud Deployment
- **Epic**: EPIC-19
- **Feature Name**: Dockerfile & Render/Railway Cloud Hosting
- **Description**: Build production Docker container for Node.js API and deploy to public cloud with HTTPS.
- **Priority**: P1 | **Component**: DevOps | **Dependencies**: SG-001
- **Complexity**: M | **Status**: Not Started

#### SG-054: Web Interfaces Hosting (Firebase Hosting)
- **Epic**: EPIC-19
- **Feature Name**: Deploy Cashier, Guard, and Manager Web Builds
- **Description**: Compile Flutter Web builds and host on Firebase Hosting with custom domain routing.
- **Priority**: P1 | **Component**: DevOps | **Dependencies**: SG-038, SG-040, SG-046
- **Complexity**: M | **Status**: Not Started

---

## 3. Dependency Graph & Critical Path

```mermaid
graph TD
    SG001[SG-001: Backend Init] --> SG002[SG-002: Firebase Setup]
    SG003[SG-003: Flutter Scaffold] --> SG006[SG-006: Auth Screens]
    SG002 --> SG005[SG-005: Register API]
    SG002 --> SG009[SG-009: Auth Middleware]
    SG009 --> SG010[SG-010: RBAC Middleware]
    SG002 --> SG012[SG-012: Product Seeding]
    SG012 --> SG013[SG-013: Barcode API]
    SG010 --> SG018[SG-018: Session Start API]
    
    SG003 --> SG021[SG-021: Camera Scanner]
    SG021 --> SG023[SG-023: Scan to Product View]
    SG013 --> SG023
    
    SG018 --> SG024[SG-024: Add to Cart API]
    SG024 --> SG025[SG-025: Cart Stepper API]
    SG025 --> SG028[SG-028: Checkout Freeze API]
    
    SG028 --> SG031[SG-031: Online Gateway]
    SG028 --> SG033[SG-033: Cash OTP API]
    
    SG033 --> SG035[SG-035: Cashier Verify API]
    SG031 --> SG036[SG-036: QR HMAC Signer]
    SG035 --> SG036
    
    SG036 --> SG037[SG-037: Receipt QR View]
    SG036 --> SG041[SG-041: Guard QR Scanner]
    SG041 --> SG042[SG-042: Guard PAID Slip]
    SG042 --> SG044[SG-044: Exit Clearance API]
```

---

## 4. Milestone Schedule

| Milestone | Target Scope | Key Deliverables |
|---|---|---|
| **M1: Foundation & Identity** | EPIC-01, EPIC-02, EPIC-03 | Node backend running, Firebase connected, Flutter Auth screens operational. |
| **M2: Scanning & Cart Engine** | EPIC-04, EPIC-06, EPIC-07, EPIC-08 | Barcode scanning functional on phone; real-time cart synchronized in Firestore. |
| **M3: Hybrid Checkout & Cashier** | EPIC-09, EPIC-10, EPIC-11, EPIC-13 | JazzCash mock and Cashier OTP verification working end-to-end. |
| **M4: Gate Verification & Receipts**| EPIC-12, EPIC-14, EPIC-16 | QR receipt generation, Guard terminal scanning, PAID/UNPAID slips, exit clearance. |
| **M5: Analytics & Final Polish** | EPIC-15, EPIC-17, EPIC-18, EPIC-19 | Manager dashboard, load testing (50 users), cloud deployment. |

---
*End of FEATURE_TICKETS.md*
