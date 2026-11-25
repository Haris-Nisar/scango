import 'dart:async';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../receipt/presentation/screens/digital_qr_receipt_screen.dart';
import '../../data/models/session_model.dart';
import '../../data/repositories/session_repository.dart';

/// Receipt Generation / Payment Processing Screen (Screen CUST-17)
/// Real-time Firestore push listener transitioning from waiting to QR receipt (SG-047)
/// Reference: docs/FRONTEND_SPEC.md Screen CUST-17 & docs/TECHNICAL_ARCHITECTURE.md Section 20
class PaymentProcessingWaitingScreen extends StatefulWidget {
  final String sessionId;
  final SessionModel? initialSession;
  final SessionRepository? sessionRepository;
  final void Function(SessionModel paidSession)? onPaymentCompleted;
  final VoidCallback? onBack;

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
  bool _isPaid = false;
  bool _isChecking = false;
  String? _errorMessage;

  late final AnimationController _pulseController;
  late final Animation<double> _pulseAnimation;
  final NumberFormat _currencyFormatter = NumberFormat('#,##0.00', 'en_US');

  @override
  void initState() {
    super.initState();
    _repository = widget.sessionRepository ?? DefaultSessionRepository();
    _session = widget.initialSession;

    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    );

    _pulseAnimation = Tween<double>(begin: 0.95, end: 1.05).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );

    if (_session != null && _session!.isPaid) {
      _handlePaymentSuccess(_session!);
    } else {
      _pulseController.repeat(reverse: true);
      _subscribeToSessionStream();
    }
  }

  @override
  void dispose() {
    _sessionSubscription?.cancel();
    _pulseController.dispose();
    super.dispose();
  }

  void _subscribeToSessionStream() {
    _sessionSubscription?.cancel();
    _sessionSubscription = _repository.streamSession(widget.sessionId).listen(
      (updatedSession) {
        if (!mounted) return;
        setState(() {
          _session = updatedSession;
        });

        if (updatedSession.isPaid && !_isPaid) {
          _handlePaymentSuccess(updatedSession);
        }
      },
      onError: (error) {
        if (!mounted) return;
        setState(() {
          _errorMessage = 'Real-time sync paused. Tap below to check manually.';
        });
      },
    );
  }

  void _handlePaymentSuccess(SessionModel paidSession) {
    if (_pulseController.isAnimating) {
      _pulseController.stop();
    }
    setState(() {
      _isPaid = true;
      _session = paidSession;
    });

    widget.onPaymentCompleted?.call(paidSession);
  }

  Future<void> _checkStatusManually() async {
    setState(() {
      _isChecking = true;
      _errorMessage = null;
    });

    try {
      final fetched = await _repository.getSessionById(widget.sessionId);
      if (!mounted) return;
      if (fetched != null) {
        setState(() {
          _session = fetched;
        });

        if (fetched.isPaid && !_isPaid) {
          _handlePaymentSuccess(fetched);
        }
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _errorMessage = 'Unable to refresh session. Please try again.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _isChecking = false;
        });
      }
    }
  }

  void _navigateToReceipt() {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => DigitalQrReceiptScreen(
          sessionId: widget.sessionId,
          session: _session,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final totalAmount = _session?.totalAmount ?? 0.0;

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.primaryNavy,
        elevation: 0,
        title: const Text(
          'Verification Processing',
          style: TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 18,
          ),
        ),
        leading: IconButton(
          key: const Key('processing_back_button'),
          icon: const Icon(Icons.arrow_back, color: Colors.white),
          onPressed: widget.onBack ?? () => Navigator.of(context).maybePop(),
        ),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 16),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.circle, color: AppColors.streamingGreen, size: 8),
                SizedBox(width: 6),
                Text(
                  'LIVE SYNC',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 0.5,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppDimensions.paddingLarge),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const SizedBox(height: 16),
              // Hero Animated Graphic State
              Center(
                child: AnimatedBuilder(
                  animation: _pulseAnimation,
                  builder: (context, child) {
                    return Transform.scale(
                      scale: _isPaid ? 1.0 : _pulseAnimation.value,
                      child: child,
                    );
                  },
                  child: Container(
                    width: 130,
                    height: 130,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: _isPaid
                          ? AppColors.successGreen.withValues(alpha: 0.12)
                          : AppColors.primaryNavy.withValues(alpha: 0.08),
                      border: Border.all(
                        color: _isPaid
                            ? AppColors.successGreen
                            : AppColors.primaryNavy.withValues(alpha: 0.3),
                        width: 3,
                      ),
                    ),
                    child: Center(
                      child: _isPaid
                          ? const Icon(
                              Icons.check_circle_rounded,
                              size: 72,
                              color: AppColors.successGreen,
                            )
                          : const SizedBox(
                              width: 56,
                              height: 56,
                              child: CircularProgressIndicator(
                                strokeWidth: 4,
                                valueColor: AlwaysStoppedAnimation<Color>(
                                  AppColors.primaryNavy,
                                ),
                              ),
                            ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 28),

              // Title and Status Messages
              Text(
                _isPaid
                    ? 'Receipt Generated Successfully'
                    : 'Receipt Generation in Progress',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 10),
              Text(
                _isPaid
                    ? 'Processing Almost Done. Your signed cryptographic exit receipt is ready!'
                    : 'Please wait for Verification Processing...\nCashier or payment gateway is confirming your transaction.',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 14,
                  color: AppColors.textSecondary,
                  height: 1.4,
                ),
              ),
              const SizedBox(height: 28),

              // Session Metadata Card
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(AppDimensions.paddingMedium),
                decoration: BoxDecoration(
                  color: AppColors.cardWhite,
                  borderRadius:
                      BorderRadius.circular(AppDimensions.radiusMedium),
                  border: Border.all(color: AppColors.borderLight),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.04),
                      blurRadius: 10,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Session ID',
                          style: TextStyle(
                            fontSize: 13,
                            color: AppColors.textSecondary,
                          ),
                        ),
                        Text(
                          widget.sessionId,
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.bold,
                            color: AppColors.primaryNavy,
                          ),
                        ),
                      ],
                    ),
                    const Divider(height: 20),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Payable Total',
                          style: TextStyle(
                            fontSize: 13,
                            color: AppColors.textSecondary,
                          ),
                        ),
                        Text(
                          'Rs. ${_currencyFormatter.format(totalAmount)}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: AppColors.textPrimary,
                          ),
                        ),
                      ],
                    ),
                    const Divider(height: 20),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Payment Status',
                          style: TextStyle(
                            fontSize: 13,
                            color: AppColors.textSecondary,
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: _isPaid
                                ? AppColors.successLight
                                : AppColors.warningLight,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            _isPaid ? 'PAID' : 'PENDING VERIFICATION',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: _isPaid
                                  ? AppColors.successGreen
                                  : AppColors.warningAmber,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),
              if (_errorMessage != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 16.0),
                  child: Text(
                    _errorMessage!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.alertRed,
                    ),
                  ),
                ),

              // Action Buttons
              if (_isPaid)
                PrimaryButton(
                  key: const Key('view_digital_receipt_button'),
                  label: 'View Digital QR Receipt',
                  onPressed: _navigateToReceipt,
                  icon: const Icon(Icons.qr_code, color: Colors.white),
                )
              else
                OutlinedButton.icon(
                  key: const Key('check_status_now_button'),
                  onPressed: _isChecking ? null : _checkStatusManually,
                  icon: _isChecking
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.refresh),
                  label: Text(_isChecking ? 'Checking...' : 'Check Status Now'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.primaryNavy,
                    side: const BorderSide(color: AppColors.primaryNavy),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 12,
                    ),
                  ),
                ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}
