# Frontend Specification Document
## Scan&Go: Integrated Self-Checkout & Queue Elimination System for Pakistan's Retail Sector

---

## 1. Frontend Overview
The Scan&Go frontend layer delivers responsive, user-friendly, and accessible interfaces tailored to four operational user roles:
1. **Customer**: High-efficiency mobile shopping experience (barcode scanning, cart management, payments, digital receipts).
2. **Cashier**: High-speed payment lookup and one-click cash verification terminal.
3. **Gate Guard**: Real-time store activity monitor, fast QR receipt scanner, and visual item verification slips.
4. **Store Manager**: Administrative operations dashboard for live floor monitoring, sales tracking, and security logs.

The visual identity is derived directly from the supplied UI design mockups (`UI/Mobile/`, `UI/Cashier/`, and `UI/Gate Dashboard/`), characterized by a trusted navy blue aesthetic (`#1B365D`), crisp typography, card-based groupings, and distinct high-contrast state signifiers (Success Green and Alert Red).

---

## 2. Frontend Technology Stack
- **Framework**: Flutter SDK 3.x (Stable Channel)
- **Programming Language**: Dart 3.x
- **State Management**: **Flutter Bloc / Cubit** (recommended for deterministic event-driven state transitions) `[TECH-REC]`
- **Barcode & Camera Engine**: `mobile_scanner: ^5.2.0` (Google ML Kit hardware-accelerated decode) `[PROPOSAL]`
- **QR Rendering**: `qr_flutter: ^4.1.0` (Scalable vector QR rendering with Level M error correction) `[PROPOSAL]`
- **HTTP Networking**: `dio: ^5.4.0` with custom interceptors for Firebase JWT token injection and retry policies
- **Real-Time Database Stream**: `cloud_firestore: ^5.4.0` snapshots
- **Local Persistence**: `shared_preferences` / `hive` for cart persistence across application restarts

---

## 3. Application Structure & Multi-Platform Strategy
To optimize development velocity and honor FYP timelines, the frontend is structured as a **single unified multi-platform Flutter codebase** supporting Android, iOS, Web, and Desktop:

```
lib/
├── app.dart                   # Global MaterialApp, dynamic theme, and route observer
├── core/
│   ├── theme/                 # AppColors, TextStyles, CardThemes, ButtonThemes
│   ├── widgets/               # Standardized buttons, textfields, status chips, bottomsheets
│   ├── network/               # Dio client and API error handlers
│   └── utils/                 # Barcode validator, PKR currency formatter
├── features/
│   ├── customer/              # Customer mobile screens (Home, Scan, Cart, Pay, Receipt)
│   ├── cashier/               # Cashier workstation views (Lookup, Verify, Confirm)
│   ├── gate_guard/            # Guard dashboard, Camera QR scanner, Slip views
│   └── manager/               # Manager analytics and real-time floor monitoring
└── main.dart
```

> [!NOTE]
> **Staff Interface Platform Resolution**: The Cashier, Gate Guard, and Store Manager interfaces share the same underlying models and API client. They render responsively on tablets, desktops, or web browsers based on the authenticated user's assigned role.

---

## 4. Design Principles
1. **Speed & Ergonomics**: In-aisle shopping requires single-handed operation; primary actions (Scan, Add, Checkout) are placed within the natural thumb zone.
2. **Instant Feedback**: Barcode scans, cart increments, and payment confirmations provide immediate haptic, visual, or auditory confirmation.
3. **High-Contrast Safety**: Gate verification statuses (PAID vs. UNPAID) utilize unmistakable visual styling (navy/green for paid, intense red border for unpaid).
4. **Tolerance for Error**: Fallback manual barcode input ensures customers are never stranded when a product label is torn or unreadable.

---

## 5. Color Palette

```
+-------------------------------------------------------------------------------------------------+
|                                     DESIGN SYSTEM COLOR PALETTE                                 |
+-------------------------------------------------------------------------------------------------+
| Primary Navy   : #1B365D (Deep brand navy; headers, primary buttons, card headers)              |
| Secondary Blue : #2A5298 (Lighter navy accent; hover states, sub-headers)                       |
| Background     : #FFFFFF / #F8F9FA (Crisp card backgrounds and clean neutral canvas)            |
| Text Primary   : #0F172A (High-contrast slate black for titles, prices, and labels)             |
| Text Secondary : #64748B (Muted grey for descriptions, timestamps, and secondary info)          |
| Success Green  : #2E7D32 / #4CAF50 (Paid badges, success checkmarks, verified slips)            |
| Alert Red      : #D32F2F / #E53935 (Unpaid alert borders, delete buttons, error alerts)        |
| Warning Yellow : #FFA000 / #FFC107 (Pending badges, cashier awaiting payment)                   |
| Border / Muted : #CBD5E1 (Input field borders, divider lines, disabled buttons)                 |
+-------------------------------------------------------------------------------------------------+
```

---

## 6. Typography System
Standardized typography hierarchy utilizing the clean geometric sans-serif font **Poppins** / **Inter**:
- **Display 1 (Headers)**: Bold, 24sp, Line Height 32sp (`#1B365D`)
- **Headline (Screen Titles)**: SemiBold, 20sp, Line Height 28sp (`#1B365D`)
- **Subhead (Card Titles, Total Amount)**: Bold, 18sp, Line Height 24sp (`#0F172A`)
- **Body Large (Product Titles, Field Labels)**: Medium, 15sp, Line Height 22sp (`#0F172A`)
- **Body Regular (Descriptions, Metadata)**: Regular, 13sp, Line Height 18sp (`#64748B`)
- **Caption / Badges**: SemiBold, 11sp, Uppercase, Line Height 14sp

---

## 7. Spacing & Layout Grid
- Base unit: **4dp**. Standardized margins:
  - `4dp`: Tight element spacing (badge padding, icon-text gap).
  - `8dp`: Element spacing within components.
  - `16dp`: Standard card padding, horizontal screen margins.
  - `24dp`: Section spacing between distinct cards.
  - `32dp`: Major screen header offsets.

---

## 8. Standardized UI Components

### 8.1 Buttons
1. **Primary Button**: Solid Navy `#1B365D` background, white text, 12dp rounded corners, minimum height 52dp.
2. **Secondary Outlined Button**: Transparent background, 1.5dp Navy `#1B365D` border, navy text.
3. **Danger Outlined Button**: Transparent background, 1.5dp Alert Red `#D32F2F` border, red text (e.g., "Clear Cart").
4. **Floating Action Button**: Centered, elevated thumb-accessible action for "Start Session" on Home navigation bar.

### 8.2 Quantity Stepper
- Rounded card housing:
  - Left: `[-]` Decrement icon button (converts to trash icon at quantity 1).
  - Center: Numerical quantity display (Bold, 16sp).
  - Right: `[+]` Increment icon button (Navy background, white plus).

### 8.3 Status Chips
- **PAID**: Green background (`#E8F5E9`), green text (`#2E7D32`), rounded pill.
- **PENDING**: Yellow background (`#FFF8E1`), dark amber text (`#FFA000`), rounded pill.
- **UNPAID**: Red background (`#FFEBEE`), red text (`#D32F2F`), rounded pill.
- **STREAMING**: Bright green badge (`#00E676`) with pulsing dot indicator.

---

## 9. Input Fields and Forms
- **Text Fields**: Clean rectangular inputs with 1dp border (`#CBD5E1`), 10dp corner radius, white background.
- **Focused State**: Border shifts to Primary Navy `#1B365D` with subtle glow.
- **Password Input**: Integrated suffix icon toggling password visibility (eye icon).
- **Manual Barcode Input**: Integrated numeric keypad modal with 0–9 digits, backspace, and submit.

---

## 10. Navigation Architecture
- **Customer App**: Bottom Navigation Bar with 5 destinations:
  1. `Home` (Store catalog, banners, category grid)
  2. `Messages` (Notifications & promotional alerts)
  3. `Start Session` (Prominent elevated center action)
  4. `Cart` (Active shopping basket)
  5. `Profile` (User settings, transaction history, saved payment methods)
- **Staff Interfaces**: Single-screen responsive dashboard layouts optimized for tablet and desktop display.

---

## 11. State-Driven UI Patterns
- **Loading States**: Shimmer placeholder skeletons for catalog cards; circular progress indicators with descriptive text for checkout and receipt generation.
- **Empty States**: Friendly illustration with call-to-action (e.g., empty cart graphic with "Your Cart is Empty now! Scan your First Product to get started").
- **Error States**: Non-blocking snackbars for transient network drops; modal alerts for critical errors (e.g., "Item Not Found" or "Card Payment Declined").
- **Success States**: Full-screen or modal animated checkmark illustrations with haptic pulse (e.g., "Added to Cart" or "Payment Successful").

---

## 12. Screen-by-Screen Specifications

### Part A: Customer Mobile Application

#### Screen CUST-01: Splash Screen
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/iPhone 13 & 14 - 1.png`)
- **Purpose**: App initialization, token check, branding display.
- **Layout**: Full-screen Solid Navy `#1B365D`. Center displays Happy Mart smiling bag logo in white.
- **Behavior**: Checks Firebase Auth state; navigates to Home (if authenticated) or Login (if unauthenticated) after 1.5 seconds.

#### Screen CUST-02: Sign In (Login)
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/login.png`)
- **Purpose**: Customer authentication.
- **UI Elements**: "Sign In" header, Social login buttons ("Continue with Google", "Continue with Facebook"), Email field, Password field with toggle, "Remember Me" checkbox, "Forgot Password?" link, Primary "Login" button, "SignUp" link.
- **Validation**: Email format regex; non-empty password.

#### Screen CUST-03: Sign Up (Registration)
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/login-7.png`, `login-8.png`)
- **Purpose**: New user account creation.
- **UI Elements**: "Sign Up" title, Full Name input, Email input, Password input, Confirm Password input, "Sign Up" button, "Sign In" link.
- **Validation**: Passwords must match; minimum 8 characters; valid email.

#### Screen CUST-04: Forgot Password & OTP Reset
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/login-3.png`, `login-5.png`, `login-1.png`)
- **Purpose**: Password recovery workflow.
- **Flow**: User enters email -> enters 4-digit reset OTP sent to inbox -> enters new password and confirms.

#### Screen CUST-05: Store Home & Catalog
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Home.png`)
- **Purpose**: Retail store landing page and category browsing.
- **UI Elements**: Top app bar with Happy Mart logo, location ("Mian Channu, Pakistan"), notification bell, "Login" pill button; search bar ("Search Products, Brands..."); promotional carousel banner ("Flash Sale Up to 70% Off"); 6 Category cards (Electronics, Fashion, Gaming, Kitchen, Beauty, Deals); 5-tab bottom navigation bar; product grid ("Flash 50% OFF").

#### Screen CUST-06: Session Start Pop-Up
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Session Pop-Up.png`)
- **Purpose**: Prompt confirmation to begin shopping session.
- **UI Elements**: Modal card over Home; hand-holding-smartphone icon; "Start Session" navy button; "Cancel" outlined button.
- **Action**: Calls `POST /api/v1/sessions/start`, transitions to `Session Start.png`.

#### Screen CUST-07: Active Shopping Session (Empty State)
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Session Start.png`)
- **Purpose**: In-store shopping home when no items are scanned.
- **UI Elements**: Navy header card displaying "Session ID: SE-233689-AU"; Card 1: "Ready to Shop - Scan Product Barcodes to add your items to your cart" with button `[📷 Scan Product ->]`; Card 2: Empty cart illustration: "Your Cart is Empty now! Scan your First Product to get started"; Bottom button: `[End Session]`.

#### Screen CUST-08: Barcode Camera Scanner
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Scan.png`)
- **Purpose**: Real-time barcode scanning using phone camera.
- **UI Elements**: Full-screen camera viewfinder; blue rounded reticle framing guide; center scanning laser line; instruction "Position Barcode within the frame"; top-left Close `(X)` icon; bottom button: `[Enter Manually]`.
- **Behavior**: Auto-detects barcode; triggers haptic vibration and calls `GET /api/v1/products/:barcode`.

#### Screen CUST-09: Manual Barcode Entry
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Scan manually.png`)
- **Purpose**: Fallback numeric barcode entry.
- **UI Elements**: Camera viewfinder partially visible; bottom white card with entered digits (e.g., `91234567899`) and enter key; bottom-docked customized numeric keypad (digits 0–9, backspace).

#### Screen CUST-10: Product Details & Add to Cart Modal
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Cart.png`, `Cart-1.png`, `Cart-2.png`)
- **Purpose**: Review product details and select quantity before adding to cart.
- **UI Elements**: Header "< Add to Cart"; White card with close `(X)` icon; product image; Product Title ("KERATIN CREAMY HAIR MASK"); Price ("Rs.2500"); Quantity selector `[-] [1] [+]`; Optional notes field ("Add any Notes here...."); Primary bottom button `[🛒 Add to Cart | Rs.2500]`.

#### Screen CUST-11: Add to Cart Confirmation
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Add to Cart.png`)
- **Purpose**: Brief intermediate confirmation.
- **UI Elements**: Centered navy circular checkmark; text: "Added to Cart - 1 x Keratin Creamy Hair Mask". Auto-dismisses back to session.

#### Screen CUST-12: Active Shopping Session (With Items)
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Cart with item.png`)
- **Purpose**: Session view reflecting live cart summary.
- **UI Elements**: Top Session ID card; "Ready to Shop" scan card; bottom summary card: Items count ("01"), Subtotal ("Rs.2500"), Total ("Rs.2500"), and Primary action button `[🛒 View Cart (1)]`; bottom `[End Session]` button.

#### Screen CUST-13: Shopping Cart (Checkout Review)
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Checkout.png`, `Checkout-1.png` to `-4.png`)
- **Purpose**: Comprehensive basket review and cart editing.
- **UI Elements**: Header "< Shopping Cart"; Item cards featuring thumbnail, remove `(X)` icon, title, unit price, and `[-] Qty [+]` controls; Navy summary card with Subtotal and Total; Action buttons: `[Clear Cart]` (red outline) and `[End Session]` (navy); Sticky bottom bar `[Checkout (Rs.2500)]`.

#### Screen CUST-14: Checkout Confirmation Bottom Sheet
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Scan counter.png`)
- **Purpose**: Pre-payment transition modal.
- **UI Elements**: Slides up over Cart; shows "Checkout - Total: Rs.2500 - Ready for Receipt Generation and Payment Method"; button `[Continue]`.

#### Screen CUST-15: Pre-Payment Receipt & Payment Method Fork
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Receipt.png`, `Receipt-1.png`, `-2.png`)
- **Purpose**: Review paper-style bill slip and select payment pathway.
- **UI Elements**: Styled digital thermal slip showing "HAPPY MART", Receipt No (`233689-SE`), Date, itemized table (Product, Qty, Price), Total Amount ("Rs.2500"); Bottom action buttons:
  - `[Online Pay]` (Primary Navy) -> routes to `Payment Method.png`
  - `[Hand Cash]` (Navy) -> routes to Cash OTP workflow

#### Screen CUST-16: Payment Selection
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Payment Method.png`)
- **Purpose**: Select online digital payment channel.
- **UI Elements**: "Select Payment Method" header; Saved method card (JazzCash `0322****141`); Other methods (Credit/Debit Card, EasyPaisa, HBL Bank, Cash at Counter); Total card (Subtotal Rs.2500, Total Amount Rs.2530 with note "T&C's are Applied"); Button `[Activate & Pay]`.

#### Screen CUST-17: Receipt Generation / Payment Processing
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Detecti ID tStarted.png`, `ID Detected.png`)
- **Purpose**: Asynchronous waiting screen while gateway or cashier confirms payment.
- **UI Elements**: Animated progress ring; "Receipt Generation in Progress - Please wait for Verification Processing..."; updates to checkmark: "Receipt Generated Successfully - Processing Almost Done".

#### Screen CUST-18: Exit Gate QR Receipt
- **Status**: `[UI-MOCKUP]` (`UI/Gate Dashboard/Scan.png` representation on mobile) / `[PROPOSAL]`
- **Purpose**: Display verifiable digital QR receipt for gate exit.
- **UI Elements**: High-density QR code rendered via `qr_flutter` containing HMAC-signed payload; Receipt number, total paid amount, paid timestamp, and instruction "Present this QR code to the Gate Guard at store exit".

#### Screen CUST-19: Exit Greeting & Completed Session
- **Status**: `[UI-MOCKUP]` (`UI/Mobile/Ending Greeting.png`, `Ending Greeting-1.png`, `-2.png`)
- **Purpose**: Exit confirmation and polite departure message.
- **UI Elements**: Friendly shopping illustration; "Amount Paid Successfully - Go and Get Receipt from the Gate"; button `[Scan Exit Gate Qr]`; transitions upon guard approval to: "Thank You For Your Valuable Time - You May Go Now".

---

### Part B: Cashier Workstation Interface

#### Screen CASH-01: Cashier Lookup Home
- **Status**: `[UI-MOCKUP]` (`UI/Cashier/Home.png`)
- **Purpose**: Fast customer session lookup at counter.
- **UI Elements**: Clean header: "Payment Verification - Cashier Workflow Management"; illustration icon; single input field: "Session ID: [Enter Session ID here...]"; Primary button `[Verify]`.

#### Screen CASH-02: Cashier Verification & Credentials View
- **Status**: `[UI-MOCKUP]` (`UI/Cashier/Check Id.png`, `Related Credentials.png`)
- **Purpose**: Confirm payable total and accept physical cash.
- **UI Elements**: Form populated with Session ID (`233689-SE`); Amount field (`Rs.2530`); End Time field (`1:30 PM`); Primary action button `[Paid]`.
- **Behavior**: Clicking "Paid" calls `POST /api/v1/cashier/verify-payment`, updating Firestore status to `PAID`.

#### Screen CASH-03: Cashier Confirmation Success
- **Status**: `[UI-MOCKUP]` (`UI/Cashier/Final Status.png`)
- **Purpose**: Operational confirmation for cashier.
- **UI Elements**: Smartphone checkmark graphic ("PAID 12:00 / PAYMENT SUCCESSFUL"); text: "Payment Successful - Details Saved in a System". Automatically resets for next customer after 3 seconds.

---

### Part C: Gate Guard Verification Interface

#### Screen GUARD-01: Gate Guard Real-Time Dashboard
- **Status**: `[UI-MOCKUP]` (`UI/Gate Dashboard/Home.png`, `Pending.png`)
- **Purpose**: Store exit activity monitor.
- **UI Elements**: Top bar with Happy Mart logo, Date, Search bar; 4 KPI Summary Cards:
  - "Active Session: 28"
  - "Completed Today: 45"
  - "Unpaid Alerts: 0"
  - "Average Exit Time: 40s"
- Live feed section: "Recent Session - Auto Updating" with filter tabs `[Paid]` and `[Pending]`, and a pulsing green `Streaming` indicator; item cards displaying Session ID, payment method, item count, timestamp, amount, and status pill.

#### Screen GUARD-02: Gate Guard QR Scanner
- **Status**: `[UI-MOCKUP]` (`UI/Gate Dashboard/Scan.png`)
- **Purpose**: Read customer digital receipt QR.
- **UI Elements**: Viewfinder with reticle; QR decoding logic calls `POST /api/v1/gate/verify-receipt`.

#### Screen GUARD-03: Verified PAID Exit Slip (Green State)
- **Status**: `[UI-MOCKUP]` (`UI/Gate Dashboard/Bill Slip.png`)
- **Purpose**: Confirm payment and visually audit customer basket.
- **UI Elements**: Digital thermal receipt displaying items, quantities, prices, total; Status field: "Paid via Wallet" (Navy/Green border); Amount field: "Rs.5450"; Time: "01:30 PM"; Bottom Print button; Action button "Approve Exit".

#### Screen GUARD-04: Security Alert UNPAID Slip (Red State)
- **Status**: `[UI-MOCKUP]` (`UI/Gate Dashboard/Unpaid Bill Slip.png`)
- **Purpose**: Prevent unauthorized exit for unpaid merchandise.
- **UI Elements**: High-contrast **intense red border** framing entire receipt; Status field: "Unpaid" with bright red border; Amount field; audible warning tone; Action: Exit rejected, customer directed to cashier.

---

### Part D: Store Manager Interface `[REQUIRED SCREEN NOT YET DESIGNED]`

#### Screen MGR-01: Store Executive Dashboard
- **Status**: `[REQUIRED SCREEN NOT YET DESIGNED]`
- **Purpose**: High-level store operational monitoring.
- **UI Elements**: Live floor occupancy counter, real-time hourly revenue graph, payment distribution pie chart (JazzCash vs EasyPaisa vs Cash), cashier performance metrics, recent security alerts table.

---
*End of FRONTEND_SPEC.md*
