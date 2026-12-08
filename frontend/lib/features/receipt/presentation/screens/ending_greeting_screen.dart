import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../session/data/models/session_model.dart';
import 'digital_qr_receipt_screen.dart';

/// Screen: Ending Greetings (Matching Image 1 Panel 4 & Image 2 Panels 1 & 2)
class EndingGreetingScreen extends StatefulWidget {
  final SessionModel session;
  final String paymentMethod;
  final GreetingStage initialStage;

  static const Color brandNavy = Color(0xFF1A3D63);

  const EndingGreetingScreen({
    super.key,
    required this.session,
    this.paymentMethod = 'Online Pay',
    this.initialStage = GreetingStage.amountPaidSuccess,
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
  late GreetingStage _currentStage;
  Timer? _stageTimer;

  static const Color brandNavy = Color(0xFF1A3D63);

  @override
  void initState() {
    super.initState();
    _currentStage = widget.initialStage;
    if (_currentStage == GreetingStage.amountPaidSuccess) {
      // Auto-advance to Exit Gate Receipt after 3.5 seconds if user does not tap the button
      _stageTimer = Timer(const Duration(milliseconds: 3500), () {
        if (!mounted) return;
        _onScanExitGateQrTapped();
      });
    } else if (_currentStage == GreetingStage.thankYouValuableTime) {
      // Auto-return to home after 3 seconds on Thank You screen
      _stageTimer = Timer(const Duration(milliseconds: 3000), () {
        if (!mounted) return;
        Navigator.of(context).popUntil((route) => route.isFirst);
      });
    }
  }

  @override
  void dispose() {
    _stageTimer?.cancel();
    super.dispose();
  }

  void _onScanExitGateQrTapped() {
    _stageTimer?.cancel();
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => DigitalQrReceiptScreen(
          sessionId: widget.session.sessionId,
          session: widget.session,
        ),
      ),
    );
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
          width: 220,
          height: 190,
          fit: BoxFit.contain,
        ),

        const SizedBox(height: 28),

        const Text(
          'Amount Paid Successfully',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 19.0,
            fontWeight: FontWeight.bold,
            color: brandNavy,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Go and Get Receipt from the Gate',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 14.5,
            fontWeight: FontWeight.w500,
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
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        _stageTimer?.cancel();
        setState(() {
          _currentStage = GreetingStage.thankYouValuableTime;
        });
        _stageTimer = Timer(const Duration(milliseconds: 2200), () {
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
      },
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            // Navy Circle Badge Illustration (assets/images/packing_in_progress.png)
            Image.asset(
              'assets/images/packing_in_progress.png',
              width: 175,
              height: 175,
              fit: BoxFit.contain,
            ),

            const SizedBox(height: 36),

            const Text(
              'Please Wait',
              style: TextStyle(
                fontSize: 19.0,
                fontWeight: FontWeight.bold,
                color: brandNavy,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Packaging and receipt printing in Progress....',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 14.5,
                fontWeight: FontWeight.w500,
                color: Colors.black87,
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// 3. Image 2 Panel 2: Thank You For Your Valuable Time
  Widget _buildThankYouView() {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        _stageTimer?.cancel();
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => DigitalQrReceiptScreen(
              sessionId: widget.session.sessionId,
              session: widget.session,
            ),
          ),
        );
      },
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            // Happy Customer Thank You Illustration (assets/images/thank_you.png)
            Image.asset(
              'assets/images/thank_you.png',
              width: 190,
              height: 190,
              fit: BoxFit.contain,
            ),

            const SizedBox(height: 36),

            const Text(
              'Thank You For Your Valuable Time',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 19.0,
                fontWeight: FontWeight.bold,
                color: brandNavy,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'You May Go Now',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 14.5,
                fontWeight: FontWeight.w500,
                color: Colors.black87,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
