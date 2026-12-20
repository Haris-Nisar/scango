# SRS / SDD wording updates (as-built)

12 December 2026 · branch `audit-fixes`

These are documentation changes, not code changes. Each item names where to edit the SRS or SDD and gives the replacement wording, so that the documents describe the system as built. The SRS and SDD files are not in this repository. Section and requirement numbers follow [SRS_SDD_CROSSCHECK.md](SRS_SDD_CROSSCHECK.md), so check each location against your copy before pasting.

For each item:
- **Where** is the requirement, use case or section to edit.
- **Replace with** is the new wording.
- **Also** lists related tables, diagrams or screenshots to update.

---

## (a) Online payments are simulated (sandbox only)

**Where:** SRS FR05-02, FR05-03 and UC06 (Pay Online); SRS external interfaces / dependencies; SDD payment sequence diagram and §5.6 payment screenshots.

**Replace with:**
> FR05-02: The system shall let the customer choose JazzCash or EasyPaisa as an online wallet. In this release, wallet payments run against a **sandbox (simulated) gateway**. The backend creates a transaction record, signs it with HMAC-SHA256 and settles it through a simulated, signed gateway callback. No real money moves and no merchant account is contacted.
>
> FR05-03: Card payment is taken at the cashier counter on a physical card terminal and recorded by the cashier as a CARD payment. Online card or bank payment (e.g. HBL) is not offered in this release.

**Also:** The backend setting `PAYMENT_MODE=sandbox` turns the simulated gateway on; with the default `live` it waits for the merchant gateway's signed callback, which needs a provisioned merchant account. Under assumptions/dependencies, add: "Live JazzCash / EasyPaisa merchant integration needs merchant credentials and is out of scope for this release." Mark any screenshot showing a live bank or card gateway as illustrative.

## (b) Password recovery matches the SRS (no wording change)

**Status:** The app now implements the SRS flow: the user enters their registered email, receives a six-digit code (valid 10 minutes, 60-second resend cooldown, limited attempts), verifies it in the app, then sets and confirms a new password in the app (`/auth/password-reset/request-otp`, `verify-otp`, `confirm`). FR01-09 to FR01-11 and UC02 need no change. Deployment needs `RESEND_API_KEY` + `PASSWORD_RESET_FROM` (or `OTP_EMAIL_WEBHOOK_URL`) and `PASSWORD_RESET_SECRET`; see `backend/.env.example`.

## (c) Facebook sign-in is out of scope

**Where:** SRS FR01-05 / FR01-06 (social sign-in) and UC01; SDD login screenshot.

**Replace with:**
> FR01-05: The system shall let a customer sign in with a Google account through Firebase Authentication.
>
> FR01-06: *(Removed.)* Facebook sign-in is out of scope for this release.

**Also:** Under scope/out-of-scope, add "Facebook sign-in". The "Continue with Facebook" button has been removed from the login screen. Replace any SDD login screenshot that shows it, or caption it as not implemented.

## (d) Gate guard list refreshes by 15-second polling

**Where:** SRS FR08-04 (and the guard-list performance NFR); SDD gate guard sequence diagram.

**Replace with:**
> FR08-04: The gate guard dashboard shall refresh its session list and summary figures automatically every **15 seconds** while the dashboard is visible, and on demand with a Refresh button. It does not use a live (push) listener.

**Also:** Describe the summary figures as "computed by the server over all of today's sessions for the store: shoppers currently active, sessions awaiting payment, sessions cleared today, and average time from payment to exit clearance". **Metric definitions (confirm with the supervisor):** *Unpaid alerts* = sessions currently awaiting payment (PENDING_PAYMENT). Actual unpaid-exit attempts are recorded separately as security alerts and appear in the guard's exit audit log. *Average exit time* = mean time from payment confirmation to the guard clearing the exit, for sessions cleared today. *Today* starts at store-local midnight (Pakistan time). If the supervisor wants "unpaid alerts" to mean attempted unpaid exits, or exit time to start at the QR scan, only `gate.service.js` `todayStats` needs to change.

This changed on 12 Dec 2026 (`GET /api/v1/gate/stats`); before that, the browser computed them from the latest 50 sessions.

## (e) App session sync uses REST plus one live listener

**Where:** SRS FR02-04 and FR04-06; SDD §5.2 architecture data-flow notes.

**Replace with:**
> FR02-04: The shopping session and cart shall be stored in Cloud Firestore through the backend REST API. The mobile app updates its session and cart from the REST responses to each action (start, scan, change quantity, remove, checkout). The app subscribes to the session document in real time **only on the payment-waiting screen**, so that it learns about payment confirmation from the cashier or wallet callback.

**Also:** Remove any wording that says the cart stays continuously synchronised across devices.

## (f) Prices include tax

**Where:** SRS FR04-05 and FR05-05; business rule BR-06; SDD price/tax attributes.

**Replace with:**
> FR04-05: Product prices are **tax-inclusive** (gross). The cart total equals the sum of line totals. The system shows the tax included in that total. Per line, it is gross × rate ÷ (1 + rate), using the product's tax rate (0 when none is assigned), rounded once per line.
>
> FR05-05: The amount the customer pays is the tax-inclusive cart total. The subtotal shown is the total minus the included tax. Tax is never added on top.

## (g) Cashier and guard pages are role-exclusive (no wording change)

**Status:** As built, the cashier endpoints and terminal accept only CASHIER, and the gate endpoints and terminal accept only GATE_GUARD, as FR06-01 and FR08-01 say. Managers and admins have their own pages and cannot use the cashier or guard terminals. No SRS change is needed.

## (h) No store QR check-in; store_id has a default

**Where:** SDD §§5.3–5.4.6 (Start Session process, sequence, DFD and activity diagrams); SRS UC03 preconditions.

**Replace with:**
> The customer starts a session by tapping **Start Session** in the app and confirming. Scanning a QR code at the store entrance, and checking the branch, are **not implemented** in this release. The backend gives every session the store ID `store_isb_f7` (the single pilot store).

**Also:** Remove the "scan store QR" and "validate branch" steps from the Start Session diagrams. Under future work, add "store-entrance QR check-in for multi-branch support".

## (i) Session ID format is numeric

**Where:** SRS FR02-02 (session identifier); SDD session class / data dictionary.

**Replace with:**
> FR02-02: Each session shall get a unique identifier in the format **`SE-######-AU`**, where `######` is a random **6-digit number** (100000–999999). The backend checks for collisions before saving it. Staff and customers may type just the six digits; the system accepts either form.

## (j) Cart stored inside the session document

**Where:** SDD §§5.4.7–5.4.9 physical data design / ERD; SRS FR10-0x data requirements.

**Replace with:**
> The cart has no collection of its own. It is stored as an embedded `items[]` array inside each `shopping_sessions` document. Each line holds barcode, name, unit price, quantity, line total and tax rate. Cart totals (`subtotal`, `tax_amount`, `total_amount`, `item_count`) are stored on the same document.

**Also:** In the ERD, delete the Cart / CartItem entities and their relationships, or show them as an embedded array.

## (k) Single users collection with role claims

**Where:** SDD physical data design (Customers, Cashiers, GateGuards tables); SDD class diagram; SRS data requirements.

**Replace with:**
> All people are stored in one `users` collection keyed by Firebase UID, with `full_name` (or `name`), `email`, `phone`, `role` and `is_active`. The role (CUSTOMER, CASHIER, GATE_GUARD, STORE_MANAGER or ADMIN) is also set as a Firebase Authentication custom claim, and the backend and Firestore rules enforce it. Firebase Authentication stores and hashes passwords. The application database stores no passwords.

**Also:** Replace the three Customers / Cashiers / GateGuards tables with the single `users` table. Remove any "password" column from it.

## (l) Session status values

**Where:** SDD session state diagram and data dictionary (states such as Flagged / Closed); SRS session lifecycle wording.

**Replace with:**
> A shopping session has one of these statuses:
> - **ACTIVE**: shopping
> - **PENDING_PAYMENT**: cart locked at checkout, waiting for payment
> - **PAID**: payment confirmed
> - **EXIT_CLEARED**: receipt verified at the gate
> - **CANCELLED**: ended by the customer
> - **ABANDONED**: no activity for more than 90 minutes
>
> There is no "Flagged" status. A rejected exit attempt is recorded as a security event in `audit_logs`. "Closed" corresponds to EXIT_CLEARED.

**Also:** Redraw the state diagram with these six states. Transitions: ACTIVE → PENDING_PAYMENT → PAID → EXIT_CLEARED. ACTIVE or PENDING_PAYMENT → CANCELLED or ABANDONED. PENDING_PAYMENT → ACTIVE when the cart is unlocked to edit.

## (m) UC03 and UC04 tables are swapped in the SRS

**Where:** SRS Table 3.3 (UC03 Start Session) and Table 3.4 (UC04 Scan Product).

**Replace with:** Swap the normal flow, preconditions and postconditions between the two tables, so that:
> **UC03 Start Session**
> - Precondition: the customer is signed in and has no active session.
> - Normal flow: tap Start Session → confirm → the system creates the session and shows its ID.
> - Postcondition: an ACTIVE session exists.
>
> **UC04 Scan Product**
> - Precondition: the customer has an ACTIVE session.
> - Normal flow: open the scanner → scan, or type a 13-digit barcode → the system shows product details → the customer adds it to the cart.
> - Postcondition: the item is in the session cart.

## (n) The gate guard uses a web dashboard

**Where:** SDD §5.4.5.3 (and any place that calls the guard interface a mobile application).

**Replace with:**
> The gate guard uses a **browser-based web dashboard** (`guard.html`) on a tablet or PC at the exit. It scans the customer's receipt QR with the device camera through the browser. There is no separate guard mobile app.

## (o) Class-diagram attributes vs Firestore fields

**Where:** SDD §5.4.2 class diagram and §5.4.9 data dictionary.

**Replace with:** Add an as-built mapping table under the class diagram:

| SDD class.attribute | Firestore collection.field |
|---|---|
| Customer.customerId / Cashier.cashierId / Guard.guardId | `users/{uid}` (`uid`, `role`) |
| Customer.name | `users.full_name` (fallback `users.name`) |
| Session.sessionId | `shopping_sessions.session_id` (also the document ID) |
| Session.startTime / endTime | `shopping_sessions.start_time` / `end_time` |
| Session.status | `shopping_sessions.status` (values in item l) |
| Session.storeId | `shopping_sessions.store_id` |
| Cart / CartItem | `shopping_sessions.items[]` (item j) |
| CartItem.productId | `items[].barcode` |
| CartItem.qty / price / subtotal | `items[].quantity` / `unit_price` / `line_total` |
| Session.totalAmount | `shopping_sessions.total_amount` (tax-inclusive) |
| Product.productId / barcode | `products/{barcode}` (`barcode`) |
| Product.price / stock | `products.unit_price` (or `price`) / `stock_quantity` |
| Payment.paymentId | `transactions/{transaction_id}` |
| Payment.method | `transactions.gateway` / `payment_method` (JAZZCASH, EASYPAISA, CASH, CARD) |
| Payment.amount / status | `transactions.amount` / `status` (INITIATED, COMPLETED, FAILED, CANCELLED) |
| Receipt.receiptId / qrCode | `shopping_sessions.receipt.receipt_no` / signed QR payload |
| ExitLog / Alert | `audit_logs` (`event_type`, `session_id`, `timestamp`) |

**Also:** As of 12 Dec 2026, cash and card counter payments are also written to `transactions` (gateway CASH or CARD, status COMPLETED, with `cashier_uid`). Every payment method now appears in `transactions`. Update FR10 wording that says only online payments create transaction records.

## (p) Cashier hold and daily log, guard exit audit log, receipt expiry (added)

**Where:** SDD §5.4.5.2 and §5.4.5.3 (cashier and gate guard activity diagrams); §5.4.7 DigitalReceipts `qrStatus`.

**As built:**
- Cashier can **hold** a session with a reason (`POST /cashier/flag-session`); payment is blocked until the cashier releases it (`POST /cashier/release-hold`). The hold is stored on the session as `hold` and both actions are audit-logged. The session `status` values are unchanged.
- Cashier "Verified Payments" is today's counter payments settled by the signed-in cashier, with cash and card totals (`GET /cashier/verified-payments`).
- Guard "Exit Audit Logs" lists today's approved exits and alerts (unpaid, replayed, tampered or expired receipts) (`GET /gate/exit-logs`).
- A receipt QR is **Valid** until used or until 24 hours after payment (`RECEIPT_TTL_HOURS`); after that it is rejected as **Expired**. **Used** is enforced as before.
- The hold is a flag on the session, not a separate Flagged status; mention that if the SDD data dictionary lists Flagged.

## (q) One admin role, period filter, alert resolution, demo payments
- **Store Manager = Admin.** There is a single `ADMIN` role everywhere (API, web terminals, app). Accounts that still carry the old `STORE_MANAGER` claim are treated as `ADMIN` automatically. Cashier and gate endpoints stay exclusive to their own roles.
- **Admin overview:** the "Database usage" card is removed; sessions, revenue, payment mix and the chart can be viewed **Daily** or **Weekly**; each security alert has a **Resolve** action (stored in `alert_resolutions`, audit logs are never edited).
- **Online payments (demo):** with `PAYMENT_MODE=sandbox` JazzCash, EasyPaisa, Card and HBL settle instantly through the simulated gateway and mark the session PAID. JazzCash and EasyPaisa carry a DEMO tag in the app.
