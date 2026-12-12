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

**Also:** Under assumptions/dependencies, add: "Live JazzCash / EasyPaisa merchant integration needs merchant credentials and is out of scope for this release." Mark any screenshot showing a live bank or card gateway as illustrative.

## (b) Password recovery uses a Firebase reset link

**Where:** SRS FR01-09, FR01-10, FR01-11 and UC02 (Recover Password); SDD UC02 activity/sequence diagram and recovery screenshots.

**Replace with:**
> FR01-09: The system shall let a user request password recovery by entering their registered email address.
>
> FR01-10: The system shall send a password-reset link to that email address using Firebase Authentication. For privacy, the app shows the same confirmation whether or not the address is registered.
>
> FR01-11: The user shall set a new password by opening the reset link, on the Firebase-hosted reset page. The new password applies to their next sign-in.

**Also:** In UC02, remove the steps "enter OTP / verification code", "verify code" and "enter new password in app". Replace them with "open the emailed link and set a new password". Remove the OTP entry and in-app reset screenshots from the SDD.

## (c) Facebook sign-in is out of scope

**Where:** SRS FR01-05 / FR01-06 (social sign-in) and UC01; SDD login screenshot.

**Replace with:**
> FR01-05: The system shall let a customer sign in with a Google account through Firebase Authentication.
>
> FR01-06: *(Removed.)* Facebook sign-in is out of scope for this release.

**Also:** Under scope/out-of-scope, add "Facebook sign-in". The login screen still shows a "Continue with Facebook" button that says "coming soon". Either caption it like that in the SDD screenshot or note that the button is a placeholder.

## (d) Gate guard list refreshes by 15-second polling

**Where:** SRS FR08-04 (and the guard-list performance NFR); SDD gate guard sequence diagram.

**Replace with:**
> FR08-04: The gate guard dashboard shall refresh its session list and summary figures automatically every **15 seconds** while the dashboard is visible, and on demand with a Refresh button. It does not use a live (push) listener.

**Also:** Describe the summary figures as "computed by the server over all of today's sessions for the store: shoppers currently active, sessions awaiting payment, sessions cleared today, and average time from payment to exit clearance". This changed on 12 Dec 2026 (`GET /api/v1/gate/stats`); before that, the browser computed them from the latest 50 sessions.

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

## (g) Managers and admins can use cashier and guard pages

**Where:** SRS FR06-01 and FR08-01; SRS user classes / roles table; SDD actor descriptions.

**Replace with:**
> FR06-01: Only authenticated staff with the CASHIER, STORE_MANAGER or ADMIN role shall access the cashier terminal.
>
> FR08-01: Only authenticated staff with the GATE_GUARD, STORE_MANAGER or ADMIN role shall access the gate guard dashboard.

**Also:** In the roles table, add: "Store Managers and Admins can do cashier and gate-guard work, for cover and supervision."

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
