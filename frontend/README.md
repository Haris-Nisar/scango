# Scan&Go Frontend Multi-Platform Application

## Overview
This directory contains the Flutter cross-platform client application for Scan&Go, serving four distinct user roles:
1. **Customer Mobile Application** (Android & iOS)
2. **Cashier Workstation Terminal** (Web & Desktop)
3. **Gate Guard Verification Terminal** (Android Tablet & Web)
4. **Store Manager Operations Dashboard** (Web Admin)

## Technology Stack
- **Framework**: Flutter SDK 3.x (Dart 3.x)
- **State Management**: Flutter Bloc / Cubit
- **Hardware Integration**: `mobile_scanner` (Barcode decode), `qr_flutter` (QR Receipt generation)
- **Networking**: `dio` (REST APIs) & `cloud_firestore` (Real-time snapshots)

## Implementation Ticket
- Frontend architecture setup is tracked under **Ticket `SG-003`: Scaffold Multi-Platform Flutter Project with Design System** in [docs/FEATURE_TICKETS.md](file:///c:/FYP/Haris_FYP/scango/docs/FEATURE_TICKETS.md).
