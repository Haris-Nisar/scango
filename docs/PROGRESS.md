# Development Progress & Task Tracking
## Scan&Go: Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector

---

## 1. Project Information
- **Project Name**: Scan&Go - Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector
- **Repository Location**: `c:\FYP\Haris_FYP\scango`
- **Current Milestone**: Phase 0 Complete (Requirements & System Architecture Frozen) -> Entering Phase 1 (Foundation)
- **Report Date**: November 22, 2026
- **Tracking Lead**: Lead Technical Architect & Project Documentation Engineer

---

## 2. Current Project Status Summary

```
+--------------------------------------------------------------------------------------------------+
|                                    CURRENT PROJECT HEALTH: GREEN                                 |
+--------------------------------------------------------------------------------------------------+
| Overall Completion       : 63.0% (Application Codebase: 34/54 Tickets) / 100% (Architecture)     |
| Current Phase            : Phase 1 (Foundation 100% -> Auth 100% -> RBAC 100% -> Catalog 100% -> Shell 100% -> Sessions 100% -> Scanning 100% -> Cart 100% -> Checkout 100% -> Payments 100% -> Cash OTP 66.7%) |
| Blockers                 : 0 Active Blockers                                                     |
| Pending Decisions        : 5 Key Architectural Decisions (Documented in PRD Section 28)          |
| Active Development Track : Sprint 11 (EPIC-11: Cash OTP Verification Workflow)                   |
+--------------------------------------------------------------------------------------------------+
```

---

## 3. Module-by-Module Progress Summary

| Module | Architectural Spec | Code Implementation | Automated Tests | Current Status | Completion % |
|---|:---:|:---:|:---:|:---:|:---:|
| **Documentation & System Architecture** | Complete | Complete | N/A | Completed | 100% |
| **Project Setup & Base Infrastructure** | Complete | Complete | Passed (Backend & Flutter & CI) | Completed | 100% |
| **Authentication & User Management** | Complete | Complete | Passed (Auth API, Screens, Staff Seeding) | Completed | 100% |
| **Role-Based Access Control (RBAC)** | Complete | Complete | Passed (Auth, Role Guard & Firestore Rules) | Completed | 100% |
| **Product Catalog & Barcode Service** | Complete | Complete | Passed (25 Seeded + Search API + Home UI) | Completed | 100% |
| **Customer Mobile Application (Shell)**| Complete | Complete | Passed (Design System, Auth UI, Navigation & Profile) | Completed | 100% |
| **Shopping Session Controller** | Complete | Complete | Passed (Start, Sweeper & Flutter UI) | Completed | 100% |
| **Barcode Scanning Engine (Camera/Keypad)**| Complete | Complete | Passed (Viewfinder, Reticle, Keypad & Add Modal) | Completed | 100% |
| **Shopping Cart & Total Calculation** | Complete | Complete | Passed (Add, Steppers, Confirmation, Review & Clear Cart) | Completed | 100% |
| **Checkout & Cart Freeze Engine** | Complete | Complete | Passed (Cart Freeze API & Pre-Payment Bill Slip UI) | Completed | 100% |
| **Online Payment (JazzCash/EasyPaisa)** | Complete | Complete | Passed (Payment Chooser UI, Wallet API & Sandbox Adapter) | Completed | 100% |
| **Cash Checkout & OTP Verification** | Complete | In Progress | Passed (Cash OTP Backend Generation & Flutter Checkout Screen) | In Progress | 66.7% |
| **Cryptographic QR Receipt Service** | Complete | Not Started | Not Started | Not Started | 0% |
| **Cashier Workstation Terminal** | Complete | Not Started | Not Started | Not Started | 0% |
| **Gate Guard Verification Terminal** | Complete | Not Started | Not Started | Not Started | 0% |
| **Store Manager Operations Dashboard** | Complete | Not Started | Not Started | Not Started | 0% |
| **Real-Time Synchronization Engine** | Complete | Not Started | Not Started | Not Started | 0% |
| **Audit Logging & Security Alerting** | Complete | Not Started | Not Started | Not Started | 0% |
| **Multi-User Load Testing (50 Users)** | Complete | Not Started | Not Started | Not Started | 0% |
| **Cloud Deployment & CI/CD** | Complete | Not Started | Not Started | Not Started | 0% |

---

## 4. Work History Log

### 4.1 Completed Work
- **Phase 0: Discovery & Architecture**:
  - Examined the FYP-I proposal document and 37+ UI mockups.
  - Authored all 6 Single Source of Truth specification documents (`PRD.md`, `TECHNICAL_ARCHITECTURE.md`, `SECURITY_AND_ACCESS.md`, `FRONTEND_SPEC.md`, `FEATURE_TICKETS.md`, `PROGRESS.md`).
  - Restructured monorepo into `reference/`, `docs/`, `frontend/`, and `backend/`.
- **Sprint 1 (EPIC-01: Foundation Complete - 100%)**:
  - **SG-001 Completed**: Initialized Node.js LTS v20.x + Express.js backend API Gateway with Clean Architecture, Winston logger, Helmet security headers, CORS, standardized API response mappers, 404 handler, and `GET /api/v1/health` endpoint verified by automated test suite `tests/health.test.js`.
  - **SG-002 Completed**: Installed `firebase-admin` v12.1.0, configured multi-strategy Firebase initialization (Service Account file, inline environment credentials, and emulator/ADC fallback) in `src/config/firebase.js`, exported `admin`, `db`, `auth`, and `firestore` singletons, and verified via `tests/firebase.test.js`.
  - **SG-003 Completed**: Scaffolding of multi-platform Flutter project in `frontend/`, added dependencies (`flutter_bloc`, `dio`, `shared_preferences`, `intl`, `equatable`), configured `AppColors`, `AppDimensions`, `AppTheme` with Primary Navy `#1B365D`, created reusable components (`PrimaryButton`, `CustomTextField`, `StatusBadge`), and verified via automated test suites `test/theme_test.dart` and `test/widget_test.dart` (6/6 tests passed).
  - **SG-004 Completed**: Authored monorepo `.gitignore` protecting secrets and build caches, configured GitHub Actions CI pipeline `.github/workflows/ci.yml` running Node.js tests and Flutter test/analyze jobs on push/PR, and established clean git commits.

- **Sprint 2 (EPIC-02: Authentication & User Management - Completed - 100%)**:
  - **SG-005 Completed**: Implemented Customer Registration & Profile Initialization backend REST endpoint (`POST /api/v1/auth/register-profile` and `GET /api/v1/auth/profile/:uid`). Developed input validator (`src/utils/validator.js`) enforcing valid Pakistani mobile phone numbers (`03XX-XXXXXXX`), email formats, and preventing unauthorized privilege escalation to staff roles (`CASHIER`, `GATE_GUARD`, `STORE_MANAGER`). Developed `src/services/auth.service.js`, `src/controllers/auth.controller.js`, `src/routes/auth.routes.js`, and added high-fidelity offline/test in-memory mock store (`src/config/mockFirebase.js`). Verified via comprehensive automated integration tests in `tests/auth.test.js` (5/5 tests passed).
  - **SG-006 Completed**: Implemented Customer Auth Screens in Flutter (`LoginScreen`, `RegisterScreen`, `ForgotPasswordScreen`, `ForgotPasswordSuccessScreen`) matching Figma mockups (`login.png`, `login-7.png`, `login-3.png`, `login-5.png`). Built domain `UserModel`, repository interface `AuthRepository` with `DefaultAuthRepository`, BLoC state management (`AuthBloc`, `AuthEvent`, `AuthState`), and validation logic. Verified via automated unit and widget test suites with 100% pass (16/16 tests passing, zero analyzer issues).
  - **SG-007 Completed**: Integrated Social Authentication via Google OAuth. Added `google_sign_in: ^6.2.1` to `frontend/pubspec.yaml`, created `AuthGoogleSignInRequested` BLoC event and state handler, implemented `signInWithGoogle()` in `AuthRepository` (supporting both real `GoogleSignIn` instance and headless simulation/test flow), and connected `LoginScreen` Google sign-in button. Verified via unit and widget tests (18/18 Flutter tests passing, zero analyzer warnings).
  - **SG-008 Completed**: Implemented Administrative CLI Script `scripts/seedStaff.js` (`npm run seed:staff`) to provision default Cashier (`staff_cashier_01`, `staff_cashier_02`), Gate Guard (`staff_guard_01`, `staff_guard_02`), and Store Manager (`staff_manager_01`) accounts. Handled Firebase Auth account provisioning, setting RBAC custom claims (`{ role }`), and Firestore `/users/{uid}` persistence. Verified via comprehensive automated test suite `tests/seedStaff.test.js` (4/4 tests passed including idempotency).

- **Sprint 3 (EPIC-03: Role-Based Access Control - Completed - 100%)**:
  - **SG-009 Completed**: Implemented Express authentication middleware `backend/src/middlewares/auth.middleware.js` (`verifyAuth`). Validates `Authorization: Bearer <token>` against Firebase Admin Auth (`auth.verifyIdToken()`), handles missing headers (`AUTH_TOKEN_MISSING`), malformed headers (`AUTH_TOKEN_MALFORMED`), invalid tokens (`AUTH_TOKEN_INVALID`), and expired tokens (`AUTH_TOKEN_EXPIRED`), and attaches authenticated `req.user` (`uid`, `email`, `role`, custom claims) to the request context. Verified via automated test suite `tests/authMiddleware.test.js` (6/6 tests passed).
  - **SG-010 Completed**: Implemented Role Verification Guard Middleware `backend/src/middlewares/role.middleware.js` (`requireRole`). Enforces strict role boundaries (`CUSTOMER`, `CASHIER`, `GATE_GUARD`, `STORE_MANAGER`), returns `401 UNAUTHENTICATED` when user context is missing, returns `403 FORBIDDEN_INSUFFICIENT_PERMISSIONS` on role mismatch, and supports multi-role arrays (e.g. `['CASHIER', 'STORE_MANAGER']`). Verified via comprehensive automated test suite `tests/roleMiddleware.test.js` (6/6 tests passed).
  - **SG-011 Completed**: Delegated declarative Cloud Firestore Security Rules authoring to specialist subagent `firestore-rules-author`. Created production rules `backend/firestore.rules` and root `firestore.rules` enforcing document-level ownership on `/users`, active session creation & updates on `/shopping_sessions`, Store Manager inventory restriction on `/products`, and append-only immutability on `/audit_logs`. Verified via automated syntax, parser, and permission matrix suite in `tests/firestoreRules.test.js`.

- **Sprint 4 (EPIC-04: Product Catalog & Inventory - 100% COMPLETE)**:
  - **SG-012 Completed**: Built CLI script `backend/scripts/seedProducts.js` (`npm run seed:products`) provisioning 25 realistic Pakistani retail products across 7 categories (Spices, Condiments, Dairy, Beverages, Snacks, Pantry, Personal Care) with valid 13-digit EAN-13 barcodes, GST tax rates, stock counts, units, and images into Firestore `/products/{barcode}`. Verified via automated test suite `tests/seedProducts.test.js` (5/5 tests passed including EAN-13 format validation, schema compliance, and idempotency).
  - **SG-013 Completed**: Implemented Product Barcode Lookup Endpoint `GET /api/v1/products/:barcode` with service-layer caching, `is_active` validation, 404 handling (`PRODUCT_NOT_FOUND`, `PRODUCT_INACTIVE`), and input validation. Verified via test suite `tests/product.test.js` (6/6 tests passed with latency < 50ms satisfying sub-100ms criteria).
  - **SG-014 Completed**: Implemented Product Search & Category Filtering API `GET /api/v1/products/search` and `GET /api/v1/products/categories` with case-insensitive search across name/description/category/barcode, pagination (`limit`, `offset`), inactive item exclusion, and route order protection. Verified via automated test suite `tests/productSearch.test.js` (10/10 tests passed).
  - **SG-015 Completed**: Built Store Home & Catalog View in Flutter (`HomeScreen` matching `UI/Mobile/Home.png`). Implemented Happy Mart store header with location badge ("Sector F-7, Islamabad"), interactive search bar with query clearing, promotional banner carousel with dot indicators, scrollable category selector chips, and 2-column PKR product card grid with quick-add actions and pull-to-refresh. Verified via comprehensive automated test suite `test/home_catalog_test.dart` (8/8 tests passed, 0 analyzer issues). **EPIC-04 is 100% Complete.**

- **Sprint 5 (EPIC-05: Customer Mobile Application Foundation - 100% COMPLETE)**:
  - **SG-016 Completed**: Implemented Customer Main Navigation Shell (`MainNavigationShell`) featuring a custom 5-destination bottom navigation architecture with persistent `IndexedStack` state preservation across Home, Messages, Cart, and Profile views. Engineered prominent center elevated notched FAB (Navy `#1B365D`) with QR scanner icon, dynamic unread messages & active cart badges, and built the Session Start modal bottom sheet (`_SessionStartModalSheet` matching `UI/Mobile/Session Pop-Up.png`). Verified via automated widget test suite `test/main_navigation_shell_test.dart` (5/5 tests passed, 0 analyzer warnings).
  - **SG-017 Completed**: Built Customer Profile & Purchase History View (`ProfileScreen` matching `UI/customer/Receipt.png` and `FRONTEND_SPEC.md`). Implemented 3 segmented tabs: Profile details (avatar, role badge, phone, home store, push/SMS preferences), Receipts history (past sessions with store, items count, PKR total, date, status, and itemized digital thermal bill receipt dialog with 18% GST tax math), and Saved Payment Methods (JazzCash, EasyPaisa, HBL Card). Connected logout confirmation with `AuthBloc`. Verified via automated widget test suite `test/profile_screen_test.dart` (4/4 tests passed, 0 analyzer warnings). **EPIC-05 is 100% Complete.**

- **Sprint 6 (EPIC-06: Shopping Session Management - 100% COMPLETE)**:
  - **SG-018 Completed**: Implemented Start Shopping Session backend REST endpoints (`POST /api/v1/sessions/start`, `GET /api/v1/sessions/active`, `GET /api/v1/sessions/:id`). Created canonical session status enumeration (`ACTIVE`, `PENDING_PAYMENT`, `PAID`, `EXIT_CLEARED`, `CANCELLED`, `ABANDONED`) in `backend/src/constants/sessionStatus.js`. Developed `backend/src/services/session.service.js` enforcing one active session per customer with concurrency check, generating standard session IDs (`SE-XXXXXX-AU`), and initializing canonical session document with items list, FBR tax totals (18% GST), and timestamps. Developed `backend/src/controllers/session.controller.js` and mounted at `backend/src/routes/session.routes.js`. Enforced customer identity matching (403 for unauthorized cross-session access). Verified via automated test suite `tests/sessionStart.test.js` (8/8 tests passed).
  - **SG-019 Completed**: Implemented Session Lifecycle & Inactivity Sweeper (`POST /api/v1/sessions/:id/cancel` and `POST /api/v1/sessions/sweep-abandoned`). Developed cancellation logic in `session.service.js` strictly enforcing state machine boundaries (rejecting cancellation on `PAID` / `EXIT_CLEARED` sessions, enforcing customer ownership isolation, and recording cancellation metadata). Integrated security anomaly detection flagging and persisting `HIGH_VALUE_CART_CANCEL` audit alerts when cancelled carts exceed PKR 10,000. Implemented BR-07 inactivity sweeper engine identifying sessions idle > 90 minutes and marking them `ABANDONED` with automated audit log records. Verified via automated test suite `tests/sessionLifecycle.test.js` (9/9 tests passed).
  - **SG-020 Completed**: Implemented Session Start Modal & Home State in Flutter (`Session Pop-Up.png` CUST-06 & `Session Start.png` CUST-07). Developed domain `SessionModel`, repository `SessionRepository` with `DefaultSessionRepository`, and `SessionBloc` state machine. Connected `MainNavigationShell` center notched FAB to display confirmation modal sheet; on confirmation, dispatches session start and transitions to in-store `SessionScreen`. Screen renders Navy Header Card with active session ID (`SE-XXXXXX-AU`), "Ready to Shop" scan trigger, empty cart illustration, and cancellation confirmation dialog with BLoC integration. Verified via automated test suite `test/session_screen_test.dart` (6/6 tests passed) and full Flutter suite (41/41 tests passing, 0 analyzer issues). **EPIC-06 is 100% Complete.**

- **Sprint 7 (EPIC-07: Barcode Scanning Engine - 100% COMPLETE)**:
  - **SG-021 Completed**: Integrated `mobile_scanner` v7.5.0 in customer camera scan screen (`Scan.png` CUST-08). Configured hardware-accelerated camera viewfinder, animated blue corner-bracketed reticle overlay (`ReticleOverlay`) with dynamic vertical laser scanning beam, flashlight torch toggle with active visual feedback, camera facing switcher, Close `(X)` dismissal button, and manual barcode entry trigger. Engineered 1.5-second scan debounce logic preventing duplicate scans and triggered medium-impact haptic feedback on detection. Configured Android camera permissions (`android.permission.CAMERA`, `android.hardware.camera`) and iOS `NSCameraUsageDescription`. Verified via automated test suite `test/scanner_screen_test.dart` (5/5 tests passed) and full Flutter suite (46/46 tests passing, 0 analyzer issues).
  - **SG-022 Completed**: Implemented Manual Barcode Entry Fallback modal sheet (`ManualBarcodeSheet` matching `UI/Mobile/Scan manually.png` CUST-09) and custom touch keypad (`NumericKeypad`). Built 0-9 numeric keys with Clear ('C') and Backspace ('⌫') actions, interactive haptic feedback, barcode string display box with dynamic 13-digit EAN-13 counter and validation badge, and primary action submit button. Wired `ScanScreen` "Enter Manually" trigger to launch the modal sheet and forward verified barcodes to the scanner callback. Verified via automated unit and widget test suite `test/manual_barcode_keypad_test.dart` (5/5 tests passed) and full Flutter suite (51/51 tests passing, 0 analyzer issues).
  - **SG-023 Completed**: Implemented Product Lookup & Add to Cart Modal Transition (`AddToCartSheet` matching `UI/Mobile/Cart.png`, `Cart-1.png`, `Cart-2.png` CUST-10). Connected `ScanScreen` camera decoder and manual barcode entry flow to `ProductRepository.getProductByBarcode(barcode)`. Implemented asynchronous loading overlay indicator, hero product image preview card, category pill, name, barcode, in-stock badge, unit price, quantity stepper with dynamic PKR total computation, optional notes/instructions field, and primary Add to Cart trigger. Handled missing/unregistered barcodes with user-friendly "Product Not Found" alert dialog. Verified via automated test suite `test/product_lookup_modal_test.dart` (6/6 tests passed) and full Flutter suite (57/57 tests passing, 0 analyzer issues). **EPIC-07 is 100% Complete.**

- **Sprint 8 (EPIC-08: Shopping Cart & Price Computation - 100% COMPLETE)**:
  - **SG-024 Completed**: Implemented Cart Item Insertion Backend Endpoint (`POST /api/v1/sessions/:id/items`). Configured JWT token verification and CUSTOMER role restriction. Enforced customer session ownership boundary (403 FORBIDDEN), session state validation rejecting additions to non-ACTIVE / locked sessions (400 CART_IMMUTABLE per BR-03), and authoritative product price resolution from `products` collection (BR-02). Handled duplicate barcode detection by merging and incrementing existing item quantities, verified inventory stock availability (400 INSUFFICIENT_STOCK), calculated item line totals, subtotal, FBR 18% GST tax, and total amount server-side, and persisted changes to Cloud Firestore with atomic timestamps. Verified via comprehensive automated test suite `tests/sessionCart.test.js` (13/13 tests passed) and full backend suite (13/13 test suites passing).
  - **SG-025 Completed**: Implemented Cart Quantity Modification & Removal Endpoints (`PATCH /api/v1/sessions/:id/items/:barcode` and convenience `DELETE /api/v1/sessions/:id/items/:barcode`). Validated customer session ownership (403), item existence in cart (404 ITEM_NOT_IN_CART), delta changes (`+1`, `-1`), absolute quantity assignments, and complete item removal on `quantity: 0`. Enforced inventory stock ceiling (400 INSUFFICIENT_STOCK), Cart Immutability on non-ACTIVE / locked sessions (400 CART_IMMUTABLE per BR-03), and recalculated line totals, subtotal, 18% FBR GST tax, and total amount with atomic persistence. Verified via automated test suite `tests/sessionCartUpdate.test.js` (12/12 tests passed) and full backend suite (14/14 test suites passing).
  - **SG-026 Completed**: Built Add to Cart Confirmation Dialog & Session Cart View in Flutter (`Cart.png`, `Add to Cart.png`, `Cart with item.png` CUST-10, CUST-11, CUST-12). Extended `SessionItemModel` with category, notes, tax rate, unit, and line total parsing. Updated `SessionRepository` and `DefaultSessionRepository` with `addItemToCart` and `updateItemQuantity` supporting real HTTP requests and high-fidelity fallback. Added `SessionAddItemRequested` and `SessionUpdateItemQuantityRequested` events to `SessionBloc`. Created `AddToCartConfirmationDialog` matching Screen CUST-11 (`Add to Cart.png`) with animated scale entry, centered navy checkmark badge, formatted item subtitle, and auto-dismiss timer. Enhanced `SessionScreen` to render live Cart Summary Card matching Screen CUST-12 (`Cart with item.png`) with item count badge, subtotal, 18% FBR GST tax, total amount in PKR, and `[View Cart (N)]` primary action button. Verified via automated unit and widget test suite `test/session_cart_view_test.dart` (5/5 tests passed) and full Flutter test suite (62/62 tests passing, 0 analyzer issues).
  - **SG-027 Completed**: Built Shopping Cart Review & Clear Cart in Flutter (`Checkout.png`, `Checkout-1.png` to `-4.png` Screen CUST-13). Added backend `DELETE /api/v1/sessions/:id/items` and service method `clearCart()` to empty items and zero totals while preserving session lifecycle boundaries (verified via backend Test 13 in `tests/sessionCartUpdate.test.js`); extended `SessionRepository` with `clearCart`, added `SessionClearCartRequested` to `SessionBloc`, and implemented `CartReviewScreen` matching Screen CUST-13 (`Checkout.png`) featuring product thumbnail cards, bold titles, unit prices, quantity stepper controls (`[-] [qty] [+]`), item removal `(X)` icon with confirmation dialog, order summary card with 18% FBR GST computation, `[Clear Cart]` action with confirmation alert, `[End Session]` action with cancellation prompt, empty cart view with scan trigger, and sticky bottom bar with `[Checkout (PKR {total})]` CTA. Verified via 9 automated tests in `test/cart_review_screen_test.dart` and full Flutter suite (71/71 tests passing, 0 analyzer issues). **EPIC-08 is 100% Complete.**

- **Sprint 9 (EPIC-09: Checkout Engine & Validation - 100% COMPLETE)**:
  - **SG-028 Completed**: Implemented Server-Side Cart Freeze & Validation Endpoint (`POST /api/v1/checkout/validate`). Configured JWT token verification and CUSTOMER role restriction. Validated customer session ownership (403 FORBIDDEN), rejected empty cart checkouts (400 CART_EMPTY), verified live warehouse inventory stock levels for all cart items (400 INSUFFICIENT_STOCK with details), and excluded discontinued/inactive items (400 PRODUCT_INACTIVE). Refreshed authoritative pricing from `products` catalog, recalculated 18% FBR GST tax, and atomically locked session document in Cloud Firestore with `status: 'PENDING_PAYMENT'`, `is_locked: true`, and `frozen_at` timestamp. Enforced BR-03 Cart Immutability strictly preventing additions, quantity adjustments, and removals on frozen sessions. Persisted `CHECKOUT_INIT` audit log in `/audit_logs` and ensured idempotent re-validation. Verified via automated test suite `tests/checkoutValidate.test.js` (12/12 tests passed) and full backend suite (15/15 test suites passing).
  - **SG-029 Completed**: Built Pre-Payment Thermal Bill Slip View in Flutter (`PrePaymentReceiptScreen` matching Screen CUST-15 `Receipt.png`, `Receipt-1.png`, `-2.png`). Implemented paper thermal bill slip with Happy Mart store branding (`Sector F-7 Markaz, Islamabad`, `Phone: +92 51 111 222 333`, `STRN: 3277876123456 | NTN: 8934521-7`, `POS-ISB-001`), UNPAID status badge, itemized product table (ITEM, QTY x PRICE, TOTAL) with 18% FBR GST math, prominent PKR Grand Total, simulated thermal barcode graphic, and FBR audit notice. Built dual payment pathway actions `[Online Pay]` (Primary Navy `#1B365D`) routing to SG-030 and `[Hand Cash]` (Secondary Navy Outlined) opening cash counter workflow dialog. Added `validateAndFreezeCart` to `SessionRepository` and `SessionCheckoutValidateRequested` to `SessionBloc`; wired `CartReviewScreen` checkout button to push `PrePaymentReceiptScreen`. Verified via 11 automated unit and widget tests in `test/pre_payment_receipt_screen_test.dart` and full Flutter suite (82/82 tests passing, 0 analyzer issues). **EPIC-09 is 100% Complete.**

- **Sprint 10 (EPIC-10: Online Payment Gateways - 100% COMPLETE)**:
  - **SG-030 Completed**: Built Payment Method Chooser in Flutter (`PaymentMethodScreen` matching Screen CUST-16 `Payment Method.png`, `Payment Method-1.png` to `-5.png`). Implemented header with 100% encrypted & secure checkout badge, active session metadata banner (`SE-XXXXXX-AU` and PKR total due), Saved Payment Method card (JazzCash `0322 •••• 141` default wallet), interactive radio-selection list for 5 channels (Saved JazzCash, Credit/Debit Card, EasyPaisa Mobile Account, HBL / 1Link Direct, and Cash at Counter), channel-specific contextual input forms with validation (wallet phone numbers, card details with CVV and expiry, bank account reference, Cash OTP counter instructions), Order Summary breakdown card calculating Subtotal, 18% FBR GST, free gateway fee, and PKR Total Amount, sticky bottom `[Activate & Pay (PKR {total})]` CTA bar, and connected navigation from `PrePaymentReceiptScreen`. Verified via 10 automated unit and widget tests in `test/payment_method_screen_test.dart` and full Flutter suite (92/92 tests passing, 0 analyzer issues).
  - **SG-031 Completed**: Implemented JazzCash / EasyPaisa Mobile Wallet Direct Debit Endpoints and IPN Webhooks (`POST /api/v1/payments/online/initiate`, `POST /api/v1/payments/online/webhook`, `GET /api/v1/payments/status/:transaction_id`). Requires JWT authentication and CUSTOMER role; validates customer ownership (403), active session freeze check (400 CART_NOT_FROZEN), empty cart check (400 CART_EMPTY), already-paid rejection (400 SESSION_ALREADY_PAID), and Pakistani mobile number format (`03XXXXXXXXX`); generates unique transaction references (`TXN-JC-...` / `TXN-EP-...`) and HMAC-SHA256 integrity signatures; persists transactions in `/transactions` and updates session with payment intent; validates webhook cryptographic signatures against shared integrity secret (401 INVALID_SIGNATURE on tampering); atomically transitions session status to `PAID` with `payment_method`, `paid_at`, `transaction_id`, and `gateway_ref`; records `PAYMENT_INITIATED`, `PAYMENT_SUCCESS`, and `PAYMENT_FAILED` audit logs in `/audit_logs`; provides idempotent duplicate webhook response without data drift. Verified via 13 automated tests in `tests/payment.test.js` and all 16 backend test suites passing.
  - **SG-032 Completed**: Implemented Payment Gateway Simulation Adapter (`backend/src/services/sandboxPaymentAdapter.js`) for deterministic academic demonstration and committee defense testing. Supports simulated outcomes (`SUCCESS`, `INSUFFICIENT_FUNDS`, `INVALID_PIN`, `USER_CANCELLED`, `TIMEOUT`), test magic phone number evaluation rules (`999` -> Insufficient Funds, `888` -> Timeout, `777` -> Invalid PIN, `000` -> User Cancelled, standard -> Success), simulated cryptographic HMAC-SHA256 IPN callbacks (`simulateWebhookCallback`), and one-step atomic settlement (`instantPay`). Mounted simulation endpoints `POST /api/v1/payments/sandbox/simulate-callback` and `POST /api/v1/payments/sandbox/instant-pay` with JWT verification and RBAC CUSTOMER guards. Verified via 20 automated tests in `tests/sandboxPayment.test.js` and all 17 backend test suites passing. **EPIC-10 is 100% Complete.**

- **Sprint 11 (EPIC-11: Cash OTP Verification Workflow - IN PROGRESS)**:
  - **SG-033 Completed**: Implemented Cash OTP Generation Backend Endpoint (`POST /api/v1/payments/cash/request-otp`). Requires JWT authentication and CUSTOMER role; validates customer session ownership (403 FORBIDDEN_SESSION_ACCESS), session state boundaries rejecting paid sessions (400 SESSION_ALREADY_PAID) and unfrozen carts (400 CART_NOT_FROZEN per BR-03), and empty cart check (400 CART_EMPTY); generates 4-digit cryptographically pseudo-random numeric code (`crypto.randomInt(1000, 10000)`), computes salted SHA-256 hash using `CASH_OTP_SALT`, and stores hash with 10-minute expiration (`expires_at = Now + 10m`, `expires_in_seconds = 600`), attempt tracking (`attempts: 0`, `max_attempts: 3`), and `payment_method_selected: 'CASH'` in Firestore `shopping_sessions`; strictly omits raw plaintext OTP from persistent database and server logs; records `CASH_OTP_GENERATED` audit log in `/audit_logs`; supports client regeneration. Verified via 28 automated integration tests in `tests/cashOtp.test.js` and all 18 backend test suites passing.
  - **SG-034 Completed**: Built Customer Cash Checkout Screen in Flutter (`CashCheckoutScreen` in `frontend/lib/features/payment/presentation/screens/cash_checkout_screen.dart`), domain model `CashOtpModel`, and `PaymentRepository` (`DefaultPaymentRepository`). Displays Happy Mart store banner, active session ID (`SE-XXXXXX-AU`), total cash payable in PKR, hero 4-digit Cash OTP in separated numeric digit boxes, real-time 10-minute countdown timer (`MM:SS`) with dynamic alert color transitions (Green/Navy -> Amber -> Red when expired), step-by-step cashier counter instructions, action buttons (`[I Have Handed Cash to Cashier]`, `[Regenerate Code]`, `[Change Payment Method]`), and expired state alert with regenerate button. Wired navigation from `PrePaymentReceiptScreen` (`[Hand Cash]`) and `PaymentMethodScreen` (`PaymentChannel.cashAtCounter`). Verified via 8 automated tests in `test/cash_checkout_screen_test.dart` and 100/100 Flutter tests passing with zero analyzer warnings.

### 4.2 Work in Progress
- Ready for **SG-035: Cashier OTP Verification Endpoint (`POST /api/v1/cashier/verify-payment`)** (Sprint 11 / EPIC-11: Cash OTP Verification Workflow - Final Ticket of Epic).

### 4.3 Blocked Tasks
- *None. No blocking issues identified.*

---

## 5. Technical Decisions Record (ADR Summary)

| Decision ID | Decision Title | Status | Rationale |
|---|---|---|---|
| **ADR-001** | Retain Three-Tier Architecture (Flutter + Node.js/Express + Firebase) | **Approved** | Mandated by approved FYP proposal baseline; provides optimal balance of mobile performance and cloud synchronization. |
| **ADR-002** | Single-Use Server Token for Exit QR Receipts | **Approved** | Prevents screenshot sharing and receipt reuse without requiring fragile client-side screenshot blocking. |
| **ADR-003** | Server-Side Authority on Product Pricing | **Approved** | Client devices are untrusted; all cart math and tax calculations occur server-side to prevent tampering. |
| **ADR-004** | Unified Multi-Platform Flutter Codebase for Staff Views | **Proposed** | Enables 90% code reuse between mobile customer app, cashier workstation, and guard tablet. |
| **ADR-005** | Fallback Numeric Keypad for Barcode Scanner | **Approved** | Protects customer experience against wrinkled or scratched physical retail barcodes in store. |

---

## 6. Detailed Task Tracking Table

| Ticket ID | Epic | Task Description | Priority | Component | Complexity | Status | Notes / Blockers |
|---|---|---|:---:|:---:|:---:|:---:|---|
| **SG-001** | EPIC-01 | Initialize Node.js/Express Project with Clean Architecture | P0 | Backend | S | Completed | Backend initialized, Winston logger, /api/v1/health operational and tested |
| **SG-002** | EPIC-01 | Configure Firebase Project, Auth & Firestore | P0 | Database | S | Completed | Firebase Admin initialized, Cloud Firestore (db) and Auth singletons operational and tested |
| **SG-003** | EPIC-01 | Scaffold Multi-Platform Flutter Project with Design System | P0 | Flutter | M | Completed | AppTheme (Navy), AppColors, AppDimensions, PrimaryButton, CustomTextField, StatusBadge implemented & tested (6/6 tests passed) |
| **SG-004** | EPIC-01 | Establish GitHub Repository & CI Linter Workflow | P1 | DevOps | S | Completed | Monorepo .gitignore configured, GitHub Actions CI workflow created (.github/workflows/ci.yml) and committed |
| **SG-005** | EPIC-02 | User Registration & Profile Initialization Endpoint | P0 | Backend | M | Completed | Profile registration & lookup API tested (5/5 tests passed), role-escalation protected |
| **SG-006** | EPIC-02 | Implement Customer Auth Screens (Login, Signup, Reset) | P0 | Flutter | L | Completed | Login, Register, Forgot Password screens built with BLoC & tested (16/16 tests passed) |
| **SG-007** | EPIC-02 | Google OAuth Integration on Mobile | P1 | Flutter | M | Completed | google_sign_in integrated, BLoC event wired & tested in LoginScreen (18/18 tests passed) |
| **SG-008** | EPIC-02 | Administrative CLI Script for Staff User Seeding | P0 | Backend | S | Completed | CLI seeder (scripts/seedStaff.js) seeds Cashiers, Guards, Manager with verified claims (4/4 tests passed) |
| **SG-009** | EPIC-03 | Implement `verifyAuth` Middleware (JWT Validation) | P0 | Security | S | Completed | JWT Bearer validation middleware built, req.user attached, tested (6/6 tests passed) |
| **SG-010** | EPIC-03 | Implement `requireRole` Middleware (RBAC) | P0 | Security | S | Completed | Role guard middleware built, multi-role & 403 forbidden enforced, tested (6/6 tests passed) |
| **SG-011** | EPIC-03 | Author & Deploy Declarative Firestore Security Rules | P0 | Security | M | Completed | Production firestore.rules authored, ownership & immutability enforced, tested (7/7 test suites passed) |
| **SG-012** | EPIC-04 | Seed Retail Product Catalog in Firestore (20+ Items) | P0 | Database | S | Completed | CLI seeder (scripts/seedProducts.js) seeded 25 Pakistani grocery items with EAN-13 barcodes (5/5 tests passed) |
| **SG-013** | EPIC-04 | Implement `GET /api/v1/products/:barcode` Endpoint | P0 | Backend | S | Completed | Sub-100ms lookup endpoint tested (6/6 tests passed, latency < 50ms, 404/inactive handled) |
| **SG-014** | EPIC-04 | Implement Product Search & Category Filtering API | P1 | Backend | M | Completed | GET /products/search & /categories tested (10/10 tests passed: query, category, pagination, 400 validation) |
| **SG-015** | EPIC-04 | Build Mobile Home Catalog Screen (`Home.png`) | P0 | Flutter | L | Completed | Store header, promo carousel, category chips, 2-col product grid tested (8/8 tests passed) |
| **SG-016** | EPIC-05 | Implement Customer Main Navigation Shell (Bottom Bar) | P0 | Flutter | M | Completed | 5-tab navigation shell with persistent state, center elevated FAB & session modal tested (5/5 tests passed) |
| **SG-017** | EPIC-05 | Build Customer Profile & Purchase History Screen | P2 | Flutter | M | Completed | Profile card, receipts history, thermal bill modal & payment methods tested (4/4 tests passed) |
| **SG-018** | EPIC-06 | Implement `POST /api/v1/sessions/start` Endpoint | P0 | Backend | M | Completed | Session uniqueness rule, SE-XXXXXX-AU ID generator, active session query tested (8/8 tests passed) |
| **SG-019** | EPIC-06 | Session Inactivity Timeout & Cancellation Engine | P1 | Backend | M | Completed | Cancellation endpoint, state transition guards, >PKR 10k anomaly alert, 90-min sweeper tested (9/9 tests passed) |
| **SG-020** | EPIC-06 | Implement Session Start Modal & Home State in Flutter | P0 | Flutter | M | Completed | Session Pop-Up (CUST-06) & Session Start (CUST-07) built with BLoC, empty cart state, tested (6/6 tests passed) |
| **SG-021** | EPIC-07 | Integrate `mobile_scanner` in Scan View (`Scan.png`) | P0 | Flutter | L | Completed | Hardware viewfinder, animated blue reticle, torch toggle, 1.5s debounce tested (5/5 tests passed) |
| **SG-022** | EPIC-07 | Implement Manual Barcode Keypad Modal (`Scan manually.png`) | P0 | Flutter | M | Completed | Numeric pad fallback (0-9, C, ⌫), EAN-13 validation badge, scan screen integration tested (5/5 tests passed) |
| **SG-023** | EPIC-07 | Connect Scanner to Product API & Launch Add Modal | P0 | Flutter | M | Completed | Product lookup from scan/manual entry, AddToCartSheet (CUST-10), stepper & price math tested (6/6 tests passed) |
| **SG-024** | EPIC-08 | Implement `POST /api/v1/sessions/:id/items` Endpoint | P0 | Backend | M | Completed | Authoritative price resolution, stock check, duplicate merge, 18% GST math tested (13/13 tests passed) |
| **SG-025** | EPIC-08 | Implement `PATCH /api/v1/sessions/:id/items/:barcode` | P0 | Backend | M | Completed | Quantity steppers (+1, -1), absolute count, removal on 0 & DELETE alias tested (12/12 tests passed) |
| **SG-026** | EPIC-08 | Implement `Cart.png`, `Add to Cart.png`, & Item Summary | P0 | Flutter | L | Completed | AddToCartConfirmationDialog (CUST-11), Cart Summary Card (CUST-12), SessionItemModel & BLoC tested (5/5 tests passed) |
| **SG-027** | EPIC-08 | Implement `Checkout.png` Basket Screen | P0 | Flutter | L | Completed | CartReviewScreen (CUST-13), steppers, clear cart, item delete, DELETE /sessions/:id/items backend route tested (9/9 tests passed) |
| **SG-028** | EPIC-09 | Server-Side Cart Freeze & Validation Endpoint | P0 | Backend | M | Completed | POST /api/v1/checkout/validate, stock checks, PENDING_PAYMENT lock, BR-03 immutability, CHECKOUT_INIT audit log tested (12/12 tests passed) |
| **SG-029** | EPIC-09 | Implement Pre-Payment Thermal Bill Slip (`Receipt.png`) | P0 | Flutter | M | Completed | PrePaymentReceiptScreen (CUST-15), thermal slip layout, itemized table, 18% GST math, dual CTAs [Online Pay] & [Hand Cash] tested (11/11 tests passed) |
| **SG-030** | EPIC-10 | Implement `Payment Method.png` Screen in Flutter | P0 | Flutter | M | Completed | PaymentMethodScreen (CUST-16), saved JazzCash, 5 channels, dynamic input forms, 18% GST math, [Activate & Pay] CTA tested (10/10 tests passed) |
| **SG-031** | EPIC-10 | JazzCash / EasyPaisa API Integration | P0 | Backend | L | Completed | Direct debit initiation, IPN webhook, HMAC-SHA256 signature, session transition to PAID & audit logging tested (13/13 tests passed) |
| **SG-032** | EPIC-10 | Mock Payment Gateway Sandbox Adapter for Testing | P0 | Backend | S | Completed | Deterministic sandbox adapter, magic test numbers, simulate-callback & instant-pay endpoints tested (20/20 tests passed) |
| **SG-033** | EPIC-11 | Implement `POST /api/v1/payments/cash/request-otp` | P0 | Backend | M | Completed | 10-min salted SHA-256 OTP code, attempts tracking, audit logs tested (28/28 tests passed) |
| **SG-034** | EPIC-11 | Display Cash OTP & Instructions in Customer App | P0 | Flutter | M | Completed | CashCheckoutScreen, CashOtpModel, 4-digit hero boxes, countdown timer & cashier instructions tested (8/8 tests passed) |
| **SG-035** | EPIC-11 | Implement `POST /api/v1/cashier/verify-payment` | P0 | Backend | M | Not Started | Cashier confirmation |
| **SG-036** | EPIC-12 | Server-Side HMAC-SHA256 Receipt Signing Service | P0 | Backend | M | Not Started | Cryptographic QR signer |
| **SG-037** | EPIC-12 | Render Digital Vector QR Receipt (`qr_flutter`) | P0 | Flutter | M | Not Started | Customer exit receipt |
| **SG-038** | EPIC-13 | Build Cashier Session ID / OTP Search Screen | P0 | Flutter/Web | M | Not Started | `UI/Cashier/Home.png` |
| **SG-039** | EPIC-13 | Implement Cashier Credentials & Final Status Views | P0 | Flutter/Web | M | Not Started | `Related Credentials.png` |
| **SG-040** | EPIC-14 | Implement Gate Guard Real-Time Activity Feed | P0 | Flutter/Tablet | L | Not Started | 4 KPI cards & stream |
| **SG-041** | EPIC-14 | Gate Guard Camera Scanner Integration (`Scan.png`) | P0 | Flutter/Tablet | M | Not Started | Decodes receipt QR |
| **SG-042** | EPIC-14 | Render Verified PAID Exit Slip (`Bill Slip.png`) | P0 | Flutter/Tablet | M | Not Started | Green slip with items |
| **SG-043** | EPIC-14 | Render Security Alert UNPAID Slip (`Unpaid Bill Slip.png`) | P0 | Flutter/Tablet | M | Not Started | Red alert warning |
| **SG-044** | EPIC-14 | Implement `POST /api/v1/gate/clear-exit` Endpoint | P0 | Backend | M | Not Started | Permanently redeems token|
| **SG-045** | EPIC-15 | Aggregated Floor Metrics API for Store Manager | P1 | Backend | M | Not Started | Floor telemetry |
| **SG-046** | EPIC-15 | Responsive Store Manager Executive Dashboard View | P1 | Flutter/Web | L | Not Started | Manager web UI |
| **SG-047** | EPIC-16 | Real-Time Firestore Snapshot Listener for Customer App | P0 | Flutter | M | Not Started | Auto-displays receipt |
| **SG-048** | EPIC-16 | Real-Time Firestore Stream for Guard Terminal | P0 | Flutter | M | Not Started | Streaming session list |
| **SG-049** | EPIC-17 | Implement Centralized Backend Audit Logging Service | P0 | Backend | M | Not Started | Immutable audit records |
| **SG-050** | EPIC-17 | Security Anomaly Detection & Dashboard Alerts | P1 | Backend | M | Not Started | Flags unpaid exits |
| **SG-051** | EPIC-18 | End-to-End Automated Integration Test Suite | P0 | Testing | L | Not Started | Full shopping flow |
| **SG-052** | EPIC-18 | 50 Concurrent Sessions Simulation (Artillery) | P1 | Testing | M | Not Started | Academic load benchmark |
| **SG-053** | EPIC-19 | Backend Containerization & Cloud Deployment | P1 | DevOps | M | Not Started | Render / Railway host |
| **SG-054** | EPIC-19 | Web Interfaces Hosting (Firebase Hosting) | P1 | DevOps | M | Not Started | Cashier & Guard web host |

---

## 7. Upcoming Milestones & Next Steps

```
+--------------------------------------------------------------------------------------------------+
|                                    NEXT RECOMMENDED ACTIONS                                      |
+--------------------------------------------------------------------------------------------------+
| 1. Finalize the 5 open project decisions documented in PRD Section 28.                          |
| 2. Execute Ticket SG-001: Initialize the Node.js/Express backend foundation.                    |
| 3. Execute Ticket SG-002: Connect the Firebase Admin SDK and test Cloud Firestore connectivity.  |
| 4. Execute Ticket SG-003: Configure Flutter dependencies, AppTheme, and core widgets.           |
+--------------------------------------------------------------------------------------------------+
```

---
*End of PROGRESS.md*
