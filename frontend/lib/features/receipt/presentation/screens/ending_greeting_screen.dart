import 'dart:async';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';
import '../../../session/data/models/session_model.dart';
import '../../../session/data/repositories/session_repository.dart';
import '../../../session/presentation/bloc/session_bloc.dart';
import '../../../session/presentation/bloc/session_event.dart';
import 'gate_qr_scan_screen.dart';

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
  Timer? _pollTimer;
  StreamSubscription<SessionModel>? _exitSub;

  static const Color brandNavy = Color(0xFF1A3D63);

  @override
  void initState() {
    super.initState();
    _currentStage = widget.initialStage;
    if (_currentStage == GreetingStage.packingInProgress) {
      _startWatchingExitClearance();
    } else if (_currentStage == GreetingStage.thankYouValuableTime) {
      _scheduleHomeReturn();
    }
  }

  void _scheduleHomeReturn() {
    _stageTimer?.cancel();
    try {
      context.read<SessionBloc>().add(const SessionCheckActiveRequested());
    } catch (_) {}
    _stageTimer = Timer(const Duration(seconds: 3), () {
      if (!mounted) return;
      Navigator.of(context).popUntil((route) => route.isFirst);
    });
  }

  void _startWatchingExitClearance() {
    _exitSub?.cancel();
    _pollTimer?.cancel();
    final repo = DefaultSessionRepository();
    try {
      _exitSub = repo.streamSession(widget.session.sessionId).listen((updated) {
        final cleared = updated.status == 'EXIT_CLEARED' || updated.receipt?['is_redeemed'] == true;
        if (cleared && mounted && _currentStage != GreetingStage.thankYouValuableTime) {
          _onExitCleared();
        }
      }, onError: (_) {});
    } catch (_) {}

    _pollTimer = Timer.periodic(const Duration(seconds: 4), (_) async {
      if (!mounted || _currentStage == GreetingStage.thankYouValuableTime) return;
      try {
        final current = await repo.getSessionById(widget.session.sessionId);
        if (current != null &&
            (current.status == 'EXIT_CLEARED' || current.receipt?['is_redeemed'] == true) &&
            mounted) {
          _onExitCleared();
        }
      } catch (_) {}
    });
  }

  void _onExitCleared() {
    _exitSub?.cancel();
    _pollTimer?.cancel();
    if (!mounted) return;
    setState(() => _currentStage = GreetingStage.thankYouValuableTime);
    _scheduleHomeReturn();
  }

  @override
  void dispose() {
    _stageTimer?.cancel();
    _pollTimer?.cancel();
    _exitSub?.cancel();
    super.dispose();
  }

  Future<void> _onScanGateQrTapped() async {
    final checkedIn = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => GateQrScanScreen(session: widget.session),
      ),
    );
    if (checkedIn == true && mounted) {
      setState(() => _currentStage = GreetingStage.packingInProgress);
      _startWatchingExitClearance();
    }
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

        // Illustration: Man pushing shopping cart (assets/images/amount_verified.png)
        Image.asset(
          'assets/images/amount_verified.png',
          width: 220,
          height: 190,
          fit: BoxFit.contain,
        ),

        const SizedBox(height: 28),

        const Text(
          'Your payment is verified successfully',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 19.0,
            fontWeight: FontWeight.bold,
            color: brandNavy,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Now go to the gate counter for packing and receipt verification.',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 14.5,
            fontWeight: FontWeight.w500,
            color: Colors.black87,
          ),
        ),

        const Spacer(),

        // Bottom Solid Navy Button: Scan Gate QR Code
        GestureDetector(
          onTap: _onScanGateQrTapped,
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
              'Scan Gate QR Code',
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
            'Your receipt is on the Gate Counter.\nPackaging and item verification in progress...',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 14.5,
              fontWeight: FontWeight.w500,
              color: Colors.black87,
            ),
          ),
        ],
      ),
    );
  }

  /// 3. Image 2 Panel 2: Thank You For Your Valuable Time
  Widget _buildThankYouView() {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        _stageTimer?.cancel();
        Navigator.of(context).popUntil((route) => route.isFirst);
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
