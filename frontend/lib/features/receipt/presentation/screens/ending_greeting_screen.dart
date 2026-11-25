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

        // Illustration: Man pushing shopping cart
        Container(
          width: 200,
          height: 180,
          alignment: Alignment.center,
          child: CustomPaint(
            size: const Size(190, 170),
            painter: _CartCustomerIllustrationPainter(),
          ),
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
          // Navy Circle Badge with Graphic & Text
          Container(
            width: 140,
            height: 140,
            decoration: const BoxDecoration(
              color: brandNavy,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: Color(0x331A3D63),
                  blurRadius: 12,
                  offset: Offset(0, 4),
                ),
              ],
            ),
            padding: const EdgeInsets.all(16),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Text(
                  'PACKING\nIN PROGRESS',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 3),
                const Text(
                  'ORDER 12:05 PM',
                  style: TextStyle(
                    color: Colors.white70,
                    fontSize: 8.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 6),
                const Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.shopping_cart_outlined, color: Colors.white, size: 22),
                    SizedBox(width: 6),
                    Icon(Icons.shopping_bag_outlined, color: Colors.white, size: 22),
                  ],
                ),
              ],
            ),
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
          // Happy Customer Thank You Illustration
          Container(
            width: 170,
            height: 170,
            alignment: Alignment.center,
            child: CustomPaint(
              size: const Size(160, 160),
              painter: _ThankYouIllustrationPainter(),
            ),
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

/// Custom Vector Painter for Image 1 Panel 4 (Man with Cart)
class _CartCustomerIllustrationPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paintNavy = Paint()
      ..color = const Color(0xFF1A3D63)
      ..style = PaintingStyle.fill;

    final paintStroke = Paint()
      ..color = const Color(0xFF1A3D63)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;

    final paintGrocery = Paint()
      ..color = const Color(0xFFE57373)
      ..style = PaintingStyle.fill;

    final paintGrocery2 = Paint()
      ..color = const Color(0xFF81C784)
      ..style = PaintingStyle.fill;

    final paintGrocery3 = Paint()
      ..color = const Color(0xFFFFB74D)
      ..style = PaintingStyle.fill;

    // Draw Shopping Cart on Left
    final cartPath = Path()
      ..moveTo(size.width * 0.15, size.height * 0.45)
      ..lineTo(size.width * 0.48, size.height * 0.45)
      ..lineTo(size.width * 0.42, size.height * 0.75)
      ..lineTo(size.width * 0.20, size.height * 0.75)
      ..close();
    canvas.drawPath(cartPath, paintStroke);

    // Cart grid lines
    canvas.drawLine(
      Offset(size.width * 0.25, size.height * 0.45),
      Offset(size.width * 0.27, size.height * 0.75),
      paintStroke,
    );
    canvas.drawLine(
      Offset(size.width * 0.35, size.height * 0.45),
      Offset(size.width * 0.35, size.height * 0.75),
      paintStroke,
    );

    // Cart Wheels
    canvas.drawCircle(Offset(size.width * 0.24, size.height * 0.85), 8, paintNavy);
    canvas.drawCircle(Offset(size.width * 0.40, size.height * 0.85), 8, paintNavy);

    // Groceries inside cart
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.18, size.height * 0.32, 18, 22),
        const Radius.circular(4),
      ),
      paintGrocery,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.26, size.height * 0.26, 20, 28),
        const Radius.circular(4),
      ),
      paintGrocery2,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.34, size.height * 0.34, 18, 20),
        const Radius.circular(4),
      ),
      paintGrocery3,
    );

    // Customer Figure on Right
    // Head
    canvas.drawCircle(Offset(size.width * 0.72, size.height * 0.22), 16, paintNavy);

    // Body
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.64, size.height * 0.36, 26, 42),
        const Radius.circular(8),
      ),
      paintNavy,
    );

    // Arms pushing cart
    canvas.drawLine(
      Offset(size.width * 0.66, size.height * 0.42),
      Offset(size.width * 0.50, size.height * 0.48),
      paintStroke,
    );

    // Legs walking
    canvas.drawLine(
      Offset(size.width * 0.68, size.height * 0.78),
      Offset(size.width * 0.62, size.height * 0.94),
      paintStroke,
    );
    canvas.drawLine(
      Offset(size.width * 0.74, size.height * 0.78),
      Offset(size.width * 0.82, size.height * 0.94),
      paintStroke,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// Custom Vector Painter for Image 2 Panel 2 (Thank You Character)
class _ThankYouIllustrationPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paintNavy = Paint()
      ..color = const Color(0xFF1A3D63)
      ..style = PaintingStyle.fill;

    final paintSpeech = Paint()
      ..color = const Color(0xFF1A3D63)
      ..style = PaintingStyle.fill;

    // Speech Bubble on top right
    final bubbleRect = RRect.fromRectAndRadius(
      Rect.fromLTWH(size.width * 0.52, size.height * 0.08, 68, 38),
      const Radius.circular(12),
    );
    canvas.drawRRect(bubbleRect, paintSpeech);

    // Speech bubble tail
    final tailPath = Path()
      ..moveTo(size.width * 0.62, size.height * 0.30)
      ..lineTo(size.width * 0.56, size.height * 0.38)
      ..lineTo(size.width * 0.68, size.height * 0.30)
      ..close();
    canvas.drawPath(tailPath, paintSpeech);

    // "THANK YOU!" text in bubble
    const textSpan = TextSpan(
      text: 'THANK\nYOU!',
      style: TextStyle(
        color: Colors.white,
        fontSize: 10,
        fontWeight: FontWeight.w900,
        height: 1.1,
      ),
    );
    final textPainter = TextPainter(
      text: textSpan,
      textAlign: TextAlign.center,
      textDirection: TextDirection.ltr,
    );
    textPainter.layout(maxWidth: 68);
    textPainter.paint(canvas, Offset(size.width * 0.52 + (68 - textPainter.width) / 2, size.height * 0.12));

    // Person Head
    canvas.drawCircle(Offset(size.width * 0.42, size.height * 0.42), 22, paintNavy);

    // Body with hand on chest
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.28, size.height * 0.64, 46, 50),
        const Radius.circular(14),
      ),
      paintNavy,
    );

    // Raised arm waving/celebrating
    final armPath = Path()
      ..moveTo(size.width * 0.58, size.height * 0.70)
      ..lineTo(size.width * 0.72, size.height * 0.52)
      ..lineTo(size.width * 0.76, size.height * 0.56)
      ..lineTo(size.width * 0.64, size.height * 0.78)
      ..close();
    canvas.drawPath(armPath, paintNavy);
    canvas.drawCircle(Offset(size.width * 0.74, size.height * 0.50), 6, paintNavy);

    // Celebration star bursts
    final paintStar = Paint()
      ..color = const Color(0xFF1A3D63)
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    canvas.drawLine(Offset(size.width * 0.20, size.height * 0.38), Offset(size.width * 0.24, size.height * 0.34), paintStar);
    canvas.drawLine(Offset(size.width * 0.22, size.height * 0.48), Offset(size.width * 0.16, size.height * 0.50), paintStar);
    canvas.drawLine(Offset(size.width * 0.28, size.height * 0.30), Offset(size.width * 0.26, size.height * 0.24), paintStar);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
