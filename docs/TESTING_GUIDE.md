# Scan&Go: Complete End-to-End Testing & Verification Guide

This guide walks you through testing the entire **Scan&Go** ecosystem across both **Automated Test Suites** and **Hands-on Interactive Manual Flows**.

---

## Part 1: Automated Test Suites (Run These First)

### 1. Run the Full Backend Test Regression (26 Suites)
The backend includes 26 automated integration, security, and lifecycle test suites that test every API endpoint, cryptographic receipt signing, cash OTP verification, and RBAC rules without requiring an external cloud server (uses fast in-memory mock Firestore & Auth provider).

Open a terminal in the root directory:
```powershell
cd C:\FYP\Haris_FYP\scango\backend
npm test
```
**What this verifies:**
- Server health & 404 routing (`health.test.js`)
- Firebase Admin SDK & Firestore schemas (`firebase.test.js`)
- Customer registration & profile retrieval (`auth.test.js`)
- Multi-persona staff seeding CLI (`seedStaff.test.js`)
- Firebase JWT middleware & token validation (`authMiddleware.test.js`)
- Role-based access control (`roleMiddleware.test.js`)
- Firestore document ownership rules (`firestoreRules.test.js`)
- Pakistani grocery catalog seeding (`seedProducts.test.js`)
- GS1 barcode lookup with 13-digit validation (`product.test.js`)
- Product search, categories & pagination (`productSearch.test.js`)
- Shopping session initialization (`sessionStart.test.js`)
- Session state machine transitions (`sessionLifecycle.test.js`)
- Real-time cart add/update/remove math (`sessionCart.test.js`, `sessionCartUpdate.test.js`)
- Cart freezing & checkout validation (`checkoutValidate.test.js`)
- JazzCash / EasyPaisa payment intents & HMAC IPN webhooks (`payment.test.js`)
- Payment gateway sandbox simulator (`sandboxPayment.test.js`)
- Salted 4-digit Cash OTP generation & 10-minute expiration (`cashOtp.test.js`)
- Cashier tender collection, change calculation & 3-attempt lock (`cashierVerify.test.js`)
- Server-side JWS HMAC-SHA256 receipt signing (`receiptSigning.test.js`)
- Gate guard exit receipt verification & replay protection (`gateVerify.test.js`)
- Store Manager operational metrics & revenue curves (`managerMetrics.test.js`)
- Centralized audit trail logging (`auditLogging.test.js`)
- Security anomaly detection engine (`anomalyDetection.test.js`)
- Full multi-persona Customer-Cashier-Guard-Manager E2E lifecycle (`e2eIntegration.test.js`)
- High-concurrency load benchmark (`loadTestSimulation.test.js`)

---

### 2. Run the High-Concurrency Load Test (50 Concurrent Shoppers)
To test high load and concurrency under peak trading conditions:
```powershell
cd C:\FYP\Haris_FYP\scango\backend
npm run test:load
```
**Expected Output:**
- 50 concurrent shoppers simulated in parallel.
- 450 total HTTP requests executed with **100% success rate (0 failures)**.
- System throughput: **>600 requests/sec**.
- p95 latency: **~100–180ms** (well within the PRD sub-second <1000ms SLA target).
- Database consistency verified across all 50 sessions in `EXIT_CLEARED` state.

---

### 3. Run the Flutter Frontend Widget & Theme Tests
Open a new PowerShell terminal:
```powershell
cd C:\FYP\Haris_FYP\scango\frontend
C:\flutter_app_development\flutter\bin\flutter.bat test
```
**What this verifies:**
- Theme configuration & Navy `#1B365D` color tokens.
- Custom text fields, buttons, and status badges.
- All screen layouts, validation checks, and state emissions across Customer, Cashier, Guard, and Manager UI components.

---

## Part 2: Hands-On Interactive Manual Testing

Follow these steps to run and test the complete user journey on your physical device or emulator.

### Step 1: Start the Backend Server
In Terminal 1:
```powershell
cd C:\FYP\Haris_FYP\scango\backend
npm start
```
You should see:
```
==================================================
  Scan&Go API Gateway running on port: 5000
  Environment: development
  Health check: http://localhost:5000/api/v1/health
==================================================
```

---

### Step 2: Launch the Flutter Mobile App
In Terminal 2:
```powershell
cd C:\FYP\Haris_FYP\scango\frontend
flutter run
```

---

### Step 3: Interactive Test Scenario A — Customer Digital Checkout

1. **Welcome Screen (`app.dart`)**:
   - The app opens with the **HAPPY MART** splash card.
   - Tap **"Get Started"** to go to the Login screen.
   - Alternatively, tap **"Browse Store Catalog"** to browse items directly.

2. **Login Screen (`LoginScreen`)**:
   - Use the pre-seeded customer credentials:
     - **Email**: `test@example.com`
     - **Password**: `password123`
   - Tap **Sign In**.
   - You will see the green notification *"Welcome back, Salman Ahmad!"* and the app will automatically transition into the **Main Navigation Shell** (`MainNavigationShell`).

3. **Store Catalog & Cart Stepper (`HomeScreen`)**:
   - Browse through categories (**Spices & Recipe Mixes**, **Dairy & Chilled**, **Beverages & Tea**, **Cooking Oil & Ghee**).
   - Use the search bar to search for products (e.g. `Shan`, `Olper`, `Tapal`).
   - Notice the item pricing in PKR and product stock counts.

4. **Self-Checkout Scanning (`ScanScreen`)**:
   - Tap the prominent center **Barcode Scan FAB** button on the bottom navigation bar.
   - Aim your phone's camera at a retail barcode or use the on-screen manual numeric keypad to type any of the standard test barcodes:
     - `8964000101114` — *Shan Biryani Masala 50g* (PKR 130)
     - `8964000101121` — *Olper's Milk 1L* (PKR 290)
     - `8964000101138` — *Tapal Danedar Black Tea 450g* (PKR 680)
     - `8964000101145` — *Dalda Cooking Oil 1L* (PKR 540)
   - Watch the product bottom sheet open with item specs, price, and an **Add to Cart** button.

5. **Cart Review & FBR 18% GST Breakdown (`CartReviewScreen`)**:
   - Tap the **Cart** icon on the bottom navigation bar.
   - Use the `+` and `-` steppers to modify quantities. Notice how the subtotal, FBR 18% GST, and grand total calculate dynamically.
   - Tap **Proceed to Checkout**.

6. **Pre-Payment Thermal Bill Slip (`PrePaymentReceiptScreen`)**:
   - The screen renders an authentic thermal receipt with Happy Mart branding (`Sector F-7 Markaz, Islamabad`, `STRN`, `NTN`), itemized line items, and an **UNPAID** status badge.
   - Tap **[Online Pay]** to test digital payment.

7. **Payment Method Chooser (`PaymentMethodScreen`)**:
   - Select **JazzCash Mobile Account** (or EasyPaisa / Credit Card).
   - Enter your mobile number (e.g., `03017654321`).
   - Tap **Activate & Pay**.
   - The payment simulation completes, and the session status atomically transitions to **PAID**.

8. **Cryptographic Digital QR Receipt (`DigitalQrReceiptScreen`)**:
   - The screen auto-advances to display a high-density vector QR code.
   - It displays the green **PAID** badge, receipt number, date/time, grand total, and instruction: *"Present this QR code to the Gate Guard at store exit"*.
   - Tap to expand the bill breakdown to review line items and tax.

---

### Step 4: Interactive Test Scenario B — Hybrid Cash-at-Counter Checkout

1. From the **Pre-Payment Thermal Bill Slip**, tap **[Hand Cash]** (or select **Cash at Counter** from the Payment Method screen).
2. **Customer Cash Checkout (`CashCheckoutScreen`)**:
   - Displays the active session ID (e.g. `SE-XXXXXX-AU`), total cash payable, and a hero **4-digit Cash OTP** in separated digit boxes (e.g. `5821`).
   - A live 10-minute countdown timer (`MM:SS`) begins ticking.
3. **Cashier Settlement Workflow**:
   - Open the **Staff Portal** (tap *Staff Portal* from the Welcome Screen or navigate to `CashierHomeScreen`).
   - Enter the Session ID or customer's 4-digit Cash OTP.
   - Enter the physical cash tender received (e.g., PKR 3,000 for a PKR 2,450 bill).
   - Tap **Verify & Settle Payment**.
   - The screen shows the exact change to return (PKR 550.00) and marks the session **PAID**.
   - The customer's mobile phone screen instantly detects the payment status change and auto-advances to the **Digital QR Receipt**!

---

### Step 5: Interactive Test Scenario C — Gate Guard Exit Verification & Replay Defense

1. Open the **Gate Guard Terminal** via the Staff Portal (`GuardDashboardScreen`).
2. Notice the live operational metrics: **Active Shoppers on Floor**, **Completed Sessions**, and **Security Alerts**.
3. Tap **Scan Customer Receipt** (`GuardScanScreen`).
4. **Legitimate Clearance**:
   - Scan the customer's QR code from Scenario A or B.
   - The terminal displays a green **Verified PAID Slip** showing the customer name, item count, and settled amount.
   - The guard taps **Approve Exit**.
   - The session transitions to `EXIT_CLEARED`, and the turnstile unlocks.
5. **Replay Defense (Screenshot Sharing Attack Simulation)**:
   - Try scanning the **same** QR code again.
   - The system immediately blocks clearance, displays a high-contrast red **Security Alert: Unpaid / Already Cleared** slip, logs an anomaly alert, and instructs the guard to detain the customer or direct them to the counter.

---

### Step 6: Interactive Test Scenario D — Store Manager Executive Analytics

1. Open the **Store Operations Dashboard** via the Staff Portal (`ManagerDashboardScreen`).
2. Review the live store intelligence:
   - **5 Top KPI Cards**: Active Shoppers, Today's Completed Sessions, Settled Revenue in PKR, Security Alerts, and Gate Clearance Velocity.
   - **Hourly Sales Velocity Curve**: Visual breakdown of store sales throughout the day.
   - **Payment Channel Distribution**: Pie/doughnut chart showing JazzCash vs. EasyPaisa vs. Cash at Counter.
   - **Cashier Speed & Performance Roster**: Throughput and collected cash by cashier.
   - **Live Security Anomaly Alerts**: Feed of replay attempts and brute-force locks with an option to acknowledge and resolve alerts.

---

## Part 3: Test Personas & Credentials Quick Reference

| Persona | Role | Default Email / Credentials | Access Capabilities |
|---|:---:|---|---|
| **Customer** | `CUSTOMER` | `test@example.com` / `password123` | Self-scanning, cart management, digital pay, Cash OTP generation |
| **Cashier** | `CASHIER` | `cashier1@happymart.pk` / `StaffPass2026!` | Cash OTP verification, tender collection, change calculation |
| **Gate Guard** | `GATE_GUARD` | `guard1@happymart.pk` / `StaffPass2026!` | QR receipt scanning, PAID/UNPAID slips, turnstile clearance |
| **Store Manager**| `STORE_MANAGER`| `manager@happymart.pk` / `StaffPass2026!` | Operations dashboard, revenue curves, anomaly resolution, audit logs |

---

## Part 4: Testing Pakistani GS1 Barcodes Quick Reference

Use these sample product codes in the camera scanner or manual entry field:
- **`8964000101114`**: Shan Biryani Masala 50g — PKR 130 (Spices)
- **`8964000101121`**: Olper's Full Cream Milk 1L — PKR 290 (Dairy)
- **`8964000101138`**: Tapal Danedar Black Tea 450g — PKR 680 (Beverages)
- **`8964000101145`**: Dalda Cooking Oil 1L — PKR 540 (Cooking Oil)
- **`8964000101152`**: National Tomato Ketchup 500g — PKR 350 (Condiments)
- **`8964000101169`**: Guard Supreme Basmati Rice 5kg — PKR 1,950 (Grains)
- **`8964000101176`**: LU Prince Chocolate Biscuits — PKR 60 (Snacks)
- **`8964000101183`**: Safeguard Pure White Soap 115g — PKR 120 (Personal Care)
