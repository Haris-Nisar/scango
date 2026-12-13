# Scan&Go Backend API Service

## Overview
This directory will contain the Node.js + Express REST API Gateway for the Scan&Go self-checkout system.

## In-app password recovery

Set `PASSWORD_RESET_SECRET` to a high-entropy secret on the backend. Configure
`RESEND_API_KEY` and `PASSWORD_RESET_FROM` (a verified sender), or set
`OTP_EMAIL_WEBHOOK_URL` for an existing HTTPS mail relay. The relay receives
`email`, `otp` and `expires_in_minutes` as JSON and can authenticate requests
with `OTP_EMAIL_WEBHOOK_TOKEN`. The Flutter app uses its configured store API.

Codes last ten minutes. Customers can request another code after one minute.
Five incorrect entries exhaust a code. Verification issues a single-use reset
token valid for ten minutes. The API updates the password through Firebase Admin.
The automated recovery test captures outgoing mail locally. A production smoke
test requires delivery to a real mailbox. [Environment settings](.env.example)

## Planned Technology Stack
- **Runtime**: Node.js LTS v20.x
- **Framework**: Express.js
- **Database Connector**: `firebase-admin` (Cloud Firestore & Firebase Authentication)
- **Security**: `helmet`, `cors`, `express-rate-limit`, `joi`
- **Logging**: `winston`, `morgan`

## Implementation Ticket
- Implementation begins with **Ticket `SG-001`: Initialize Node.js/Express Project with Clean Architecture** in [docs/FEATURE_TICKETS.md](file:///c:/FYP/Haris_FYP/scango/docs/FEATURE_TICKETS.md).
