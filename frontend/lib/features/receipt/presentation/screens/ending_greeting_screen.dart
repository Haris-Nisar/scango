import 'dart:async';
import 'package:flutter/material.dart';
import '../../../session/data/models/session_model.dart';
import 'digital_qr_receipt_screen.dart';

/// Screen: Ending Greetings (Matching Image 1 Panel 4 & Image 2 Panels 1 & 2)
class EndingGreetingScreen extends StatefulWidget {
  final SessionModel session;
  final String paymentMethod;

  static const Color brandNavy = Color(0xFF1A3D63);

  const EndingGreetingScreen({
    super.key,
    required this.session,
    this.paymentMethod = 'Online Pay',
  });

  @override
  State<EndingGreetingScreen> createState() => _EndingGreetingScreenState();
}

enum GreetingStage {
  amountPaidSuccess, // Image 1 Panel 4: Amount Paid Successfully + Scan Exit Gate Qr
  packingInProgress, // Image 2 Panel 1: Please Wait - Packaging and receipt printing in Progress
  thankYouValuableTime, // Image 2 Panel 2: Thank You For Your Valuable Time - You May Go Now
}

class _EndingGreetingScreenState extends State<EndingGreetingScreen> {
  GreetingStage _currentStage = GreetingStage.amountPaidSuccess;
  Timer? _stageTimer;

  static const Color brandNavy = Color(0xFF1A3D63);

  @override
  void dispose() {
    _stageTimer?.cancel();
    super.dispose();
  }

  void _onScanExitGateQrTapped() {
    // Transition to Stage 2: Packaging in Progress (Image 2 Panel 1)
    setState(() {
      _currentStage = GreetingStage.packingInProgress;
    });

    // After 2.5 seconds, transition to Stage 3: Thank You (Image 2 Panel 2)
    _stageTimer = Timer(const Duration(milliseconds: 2500), () {
      if (!mounted) return;
      setState(() {
        _currentStage = GreetingStage.thankYouValuableTime;
      });

      // After 2.5 seconds in Thank You, route to final Digital QR Receipt
      _stageTimer = Timer(const Duration(milliseconds: 2500), () {
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => DigitalQrReceiptScreen(
              sessionId: widget.session.sessionId,
              session: widget.session,
            ),
          ),
        );
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
          child: _buildCurrentStageView(),
        ),
      ),
    );
  }

  Widget _buildCurrentStageView() {
    switch (_currentStage) {
      case GreetingStage.amountPaidSuccess:
        return _buildAmountPaidSuccessView();
      case GreetingStage.packingInProgress:
        return _buildPackingInProgressView();
      case GreetingStage.thankYouValuableTime:
        return _buildThankYouView();
    }
  }

  /// 1. Image 1 Panel 4: Amount Paid Successfully
  Widget _buildAmountPaidSuccessView() {
    return Column(
      children: [
        const Spacer(),

        // Illustration: Man pushing shopping cart (assets/images/amount_paid.png)
        Image.asset(
          'assets/images/amount_paid.png',
          width: 210,
          height: 180,
          fit: BoxFit.contain,
        ),

        const SizedBox(height: 28),

        const Text(
          'Amount Paid Successfully',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 18.0,
            fontWeight: FontWeight.bold,
            color: Colors.black87,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Go and Get Receipt from the Gate',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 14.0,
            color: Colors.black87,
          ),
        ),

        const Spacer(),

        // Bottom Solid Navy Button: Scan Exit Gate Qr
        GestureDetector(
          onTap: _onScanExitGateQrTapped,
          child: Container(
            height: 50,
            width: double.infinity,
            decoration: BoxDecoration(
              color: brandNavy,
              borderRadius: BorderRadius.circular(12),
              boxShadow: [
                BoxShadow(
                  color: brandNavy.withValues(alpha: 0.3),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            alignment: Alignment.center,
            child: const Text(
              'Scan Exit Gate Qr',
              style: TextStyle(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.bold,
                letterSpacing: 0.3,
              ),
            ),
          ),
        ),

        const SizedBox(height: 14),
      ],
    );
  }

  /// 2. Image 2 Panel 1: Packaging in Progress
  Widget _buildPackingInProgressView() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          // Navy Circle Badge Illustration (assets/images/packing_in_progress.png)
          Image.asset(
            'assets/images/packing_in_progress.png',
            width: 170,
            height: 170,
            fit: BoxFit.contain,
          ),

          const SizedBox(height: 36),

          const Text(
            'Please Wait',
            style: TextStyle(
              fontSize: 18.0,
              fontWeight: FontWeight.bold,
              color: brandNavy,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Packaging and receipt printing in Progress....',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 14.0,
              color: Colors.black87,
            ),
          ),
        ],
      ),
    );
  }

  /// 3. Image 2 Panel 2: Thank You For Your Valuable Time
  Widget _buildThankYouView() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          // Happy Customer Thank You Illustration (assets/images/thank_you.png)
          Image.asset(
            'assets/images/thank_you.png',
            width: 180,
            height: 180,
            fit: BoxFit.contain,
          ),

          const SizedBox(height: 36),

          const Text(
            'Thank You For Your Valuable Time',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 18.0,
              fontWeight: FontWeight.bold,
              color: brandNavy,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'You May Go Now',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 14.0,
              color: Colors.black87,
            ),
          ),
        ],
      ),
    );
  }
}
