# Scan&Go: Integrated Self-Checkout & Queue Elimination System
### Pakistan's Retail Sector Final Year Project (FYP)

---

## 1. Project Overview
**Scan&Go** supports in-store barcode scanning, cart review, cash checkout with cashier verification, and single-use QR receipts. The mobile app also offers JazzCash and EasyPaisa through a simulated gateway contract. Card and HBL direct debit appear as unavailable.

- **Institution**: Air University, Islamabad — Faculty of Computing & AI
- **Department**: Department of Computer Science
- **Supervisors**: Hafiz Anas Ali (Supervisor), Muhammad Haseeb Nasir (Co-Supervisor)
- **Developers**: Muhammad Haris Nisar (Reg: 233689), M Waleed Qasim (Reg: 233694)

---

## 2. Repository Structure

```
ScanAndGo/
│
├── reference/                          # Project proposal and original UI designs
│   ├── proposal.docx                   # Approved FYP-I proposal document
│   └── UI/                             # Extracted UI design mockups (37+ screens)
│       ├── customer/                   # Customer mobile shopping app screens
│       ├── cashier/                    # Cashier workstation verification screens
│       └── gate_guard/                 # Gate guard exit audit & verification screens
│
├── docs/                               # Single Source of Truth project documentation
│   ├── PRD.md                          # Product Requirements Document (38 FRs, 11 NFRs)
│   ├── TECHNICAL_ARCHITECTURE.md       # Three-Tier Distributed Architecture & APIs
│   ├── SECURITY_AND_ACCESS.md          # Zero-Trust RBAC, Cash OTP & QR security
│   ├── FRONTEND_SPEC.md                # Design system & screen-by-screen specifications
│   ├── FEATURE_TICKETS.md              # Actionable backlog (19 Epics, 54 Tickets)
│   └── PROGRESS.md                     # Live development tracking & status ledger
│
├── frontend/                           # Cross-platform Flutter application (Mobile & Web)
│   ├── lib/                            # Dart source code (Clean Architecture)
│   ├── android/                        # Android deployment target
│   ├── ios/                            # iOS deployment target
│   ├── web/                            # Web deployment target (Staff & Manager)
│   └── pubspec.yaml                    # Flutter dependencies & asset configuration
│
├── backend/                            # Node.js + Express REST API Gateway (to be initialized)
│   └── (Node.js project - later)
│
└── README.md                           # Master repository documentation
```

---

## 3. Documentation Index

The `docs/` directory contains the complete architectural and business specifications:

1. [PRD.md](file:///c:/FYP/Haris_FYP/scango/docs/PRD.md): Product vision, user personas, end-to-end workflows, business rules, lifecycle state machines, and functional requirements.
2. [TECHNICAL_ARCHITECTURE.md](file:///c:/FYP/Haris_FYP/scango/docs/TECHNICAL_ARCHITECTURE.md): System architecture, component diagrams, Cloud Firestore collection schemas, REST API specs (16 endpoints), and sequence diagrams.
3. [SECURITY_AND_ACCESS.md](file:///c:/FYP/Haris_FYP/scango/docs/SECURITY_AND_ACCESS.md): Zero-trust security principles, Role-Based Access Control matrix, declarative Firestore security rules, cash OTP cryptographic hashing, and exit QR single-use token lifecycle.
4. [FRONTEND_SPEC.md](file:///c:/FYP/Haris_FYP/scango/docs/FRONTEND_SPEC.md): Design system, navy color palette (`#1B365D`), typography, component library, and detailed screen-by-screen specifications for Customer, Cashier, Guard, and Manager interfaces.
5. [FEATURE_TICKETS.md](file:///c:/FYP/Haris_FYP/scango/docs/FEATURE_TICKETS.md): Decomposed implementation backlog of 54 tickets across 19 Epics with dependencies, complexity estimates, and acceptance criteria.
6. [PROGRESS.md](file:///c:/FYP/Haris_FYP/scango/docs/PROGRESS.md): Live progress tracker, Architectural Decision Records (ADRs), and sprint execution ledger.

---

## 4. Primary Technology Stack

- **Customer & Staff Frontend**: Flutter SDK 3.x, Dart 3.x
  - Camera Barcode Engine: `mobile_scanner` (Google ML Kit)
  - QR Code Generation: `qr_flutter`
  - Networking: `dio`
- **Application Backend Tier**: Node.js LTS v20.x, Express.js REST APIs
- **Data & Identity Tier**: Google Cloud Firestore (Real-time NoSQL), Firebase Authentication (Custom Claims)
- **Payment Gateway Integration**: Simulated JazzCash and EasyPaisa callbacks

---

## 5. Development Status

| Phase | Description | Status |
|---|---|:---:|
| **Phase 0** | Workspace Organization, System Architecture & Comprehensive Documentation | **100% COMPLETE** |
| **Phase 1** | Foundation Scaffolding (Backend Express setup & Flutter theme scaffolding) | Ready to Begin |
| **Phase 2** | Catalog, Barcode Scanner & Real-Time Cart Synchronization | Pending |
| **Phase 3** | Hybrid Payments (JazzCash/EasyPaisa & Cashier OTP verification) | Pending |
| **Phase 4** | Cryptographic QR Receipts & Gate Guard Verification Terminal | Pending |
| **Phase 5** | Store Manager Dashboard, 50-User Concurrency Testing & Deployment | Pending |

---
*For development tasks, see [docs/FEATURE_TICKETS.md](file:///c:/FYP/Haris_FYP/scango/docs/FEATURE_TICKETS.md).*

## Checkout configuration

Android emulator debug builds use `http://10.0.2.2:5000/api/v1` by default. Start the backend with `npm start` from `backend/`. Flutter profile and release builds and production web terminals default to `https://scango-api-gateway.onrender.com/api/v1`. To use a different backend, set the Flutter build define `SCANGO_API_BASE_URL` or the terminal build variable `VITE_API_BASE_URL` to the API URL including `/api/v1`. The hosting workflow reads the latter from GitHub Actions repository variables. Vite development uses its local proxy.

Staff sign-in uses Firebase Authentication with Email/Password enabled, the backend's `FIREBASE_WEB_API_KEY`, and a staff role assigned through Admin SDK custom claims. Existing staff stored only in Firestore need a Firebase Auth account and a password reset before sign-in. The staff seed script assigns a random initial password to newly created accounts. Deliver a Firebase password-reset link through your normal onboarding channel.

Configure `RECEIPT_HMAC_SECRET`, `CASH_OTP_SALT`, and the enabled gateway's callback secret in the backend environment. The repository's payment adapter implements a simulated gateway contract. Confirm the actual provider's merchant integration and callback format before accepting live payments. Simulation routes require both `NODE_ENV=test` and `USE_MOCK_DB=true`.
