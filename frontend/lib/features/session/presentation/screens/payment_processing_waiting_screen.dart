import 'dart:async';
import 'package:flutter/material.dart';
import '../../../receipt/presentation/screens/digital_qr_receipt_screen.dart';
import '../../../receipt/presentation/screens/ending_greeting_screen.dart';
import '../../data/models/session_model.dart';
import '../../data/repositories/session_repository.dart';

/// Screen: Receipt Generation & Verification Processing (Matching Image 2)
class PaymentProcessingWaitingScreen extends StatefulWidget {
  final String sessionId;
  final SessionModel? initialSession;
  final SessionRepository? sessionRepository;
  final void Function(SessionModel paidSession)? onPaymentCompleted;
  final VoidCallback? onBack;

  static const Color brandNavy = Color(0xFF1A3D63);

  const PaymentProcessingWaitingScreen({
    super.key,
    required this.sessionId,
    this.initialSession,
    this.sessionRepository,
    this.onPaymentCompleted,
    this.onBack,
  });

  @override
  State<PaymentProcessingWaitingScreen> createState() =>
      _PaymentProcessingWaitingScreenState();
}

class _PaymentProcessingWaitingScreenState
    extends State<PaymentProcessingWaitingScreen>
    with SingleTickerProviderStateMixin {
  late final SessionRepository _repository;
  StreamSubscription<SessionModel>? _sessionSubscription;

  SessionModel? _session;
  bool _isSuccess = false;
  Timer? _progressTimer;
  Timer? _navigationTimer;

  late final AnimationController _spinController;

  static const Color brandNavy = Color(0xFF1A3D63);

  @override
  void initState() {
    super.initState();
    _repository = widget.sessionRepository ?? DefaultSessionRepository();
    _session = widget.initialSession;

    _spinController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat();

    // Start in Progress State (Image 2 Left: Receipt Generation in Progress)
    // After 2.5 seconds, transition to Success State (Image 2 Right: Receipt Generated Successfully)
    _progressTimer = Timer(const Duration(milliseconds: 2400), () {
      if (mounted) {
        setState(() {
          _isSuccess = true;
        });

        // After 1.5 seconds of Success state, navigate to the QR Receipt screen
        _navigationTimer = Timer(const Duration(milliseconds: 1500), () {
          if (mounted) {
            _navigateToReceipt();
          }
        });
      }
    });

    _subscribeToSessionStream();
  }

  @override
  void dispose() {
    _progressTimer?.cancel();
    _navigationTimer?.cancel();
    _sessionSubscription?.cancel();
    _spinController.dispose();
    super.dispose();
  }

  void _subscribeToSessionStream() {
    try {
      _sessionSubscription = _repository.streamSession(widget.sessionId).listen(
        (updatedSession) {
          if (!mounted) return;
          _session = updatedSession;
          if (updatedSession.isPaid && !_isSuccess) {
            setState(() {
              _isSuccess = true;
            });
            _navigationTimer?.cancel();
            _navigationTimer = Timer(const Duration(milliseconds: 1500), () {
              if (mounted) _navigateToReceipt();
            });
          }
        },
        onError: (_) {},
      );
    } catch (_) {}
  }

  void _navigateToReceipt() {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => EndingGreetingScreen(
          session: _session,
          paymentMethod: 'Online Gateway',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24.0),
            child: _isSuccess
                ? _buildSuccessView()
                : _buildInProgressView(),
          ),
        ),
      ),
    );
  }

  /// Image 2 Left Panel: Detecti ID tStarted (Receipt Generation in Progress)
  Widget _buildInProgressView() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        // Circular Dashed Ring with Checkmark Graphic
        Stack(
          alignment: Alignment.center,
          children: [
            RotationTransition(
              turns: _spinController,
              child: SizedBox(
                width: 72,
                height: 72,
                child: CircularProgressIndicator(
                  strokeWidth: 3.5,
                  valueColor: const AlwaysStoppedAnimation<Color>(brandNavy),
                  backgroundColor: brandNavy.withValues(alpha: 0.15),
                ),
              ),
            ),
            const Icon(
              Icons.check_rounded,
              color: brandNavy,
              size: 34,
            ),
          ],
        ),
        const SizedBox(height: 32),

        // Text Content
        const Text(
          'Receipt Generation in Progress',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 18.0,
            fontWeight: FontWeight.bold,
            color: brandNavy,
            letterSpacing: 0.2,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Please wait for Verification Processing...',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 14.0,
            color: Colors.black87,
            height: 1.3,
          ),
        ),
      ],
    );
  }

  /// Image 2 Right Panel: ID Detected (Receipt Generated Successfully)
  Widget _buildSuccessView() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        // Solid Navy Circle with White Checkmark
        Container(
          width: 72,
          height: 72,
          decoration: const BoxDecoration(
            color: brandNavy,
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(
                color: Color(0x331A3D63),
                blurRadius: 10,
                offset: Offset(0, 4),
              ),
            ],
          ),
          alignment: Alignment.center,
          child: const Icon(
            Icons.check_rounded,
            color: Colors.white,
            size: 40,
          ),
        ),
        const SizedBox(height: 32),

        // Text Content
        const Text(
          'Receipt Generated Successfully',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 18.0,
            fontWeight: FontWeight.bold,
            color: brandNavy,
            letterSpacing: 0.2,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Processing Almost Done',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 14.0,
            color: Colors.black87,
            height: 1.3,
          ),
        ),
      ],
    );
  }
}
