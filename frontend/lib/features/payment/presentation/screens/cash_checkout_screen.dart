import 'dart:async';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../session/data/models/session_model.dart';
import '../../data/models/cash_otp_model.dart';
import '../../data/repositories/payment_repository.dart';
import '../../../receipt/presentation/screens/digital_qr_receipt_screen.dart';
import '../../../receipt/presentation/screens/ending_greeting_screen.dart';

/// Screen SG-034: Customer Cash Checkout Screen (Flutter)
/// Displays 4-digit Cash OTP, 10-minute countdown timer, total payable amount,
/// and fast-track cashier counter instructions.
/// Reference: docs/FEATURE_TICKETS.md SG-034 & docs/SECURITY_AND_ACCESS.md Section 12
class CashCheckoutScreen extends StatefulWidget {
  final SessionModel session;
  final CashOtpModel? initialOtp;
  final PaymentRepository? paymentRepository;
  final VoidCallback? onChangePaymentMethod;
  final VoidCallback? onStatusConfirmed;
  final bool enableTimer;

  const CashCheckoutScreen({
    super.key,
    required this.session,
    this.initialOtp,
    this.paymentRepository,
    this.onChangePaymentMethod,
    this.onStatusConfirmed,
    this.enableTimer = true,
  });

  @override
  State<CashCheckoutScreen> createState() => _CashCheckoutScreenState();
}

class _CashCheckoutScreenState extends State<CashCheckoutScreen> {
  late final PaymentRepository _repository;
  CashOtpModel? _otp;
  bool _isLoading = false;
  String? _errorMessage;
  Timer? _countdownTimer;
  int _secondsRemaining = 600;

  @override
  void initState() {
    super.initState();
    _repository = widget.paymentRepository ?? DefaultPaymentRepository();

    if (widget.initialOtp != null) {
      _otp = widget.initialOtp;
      _secondsRemaining = widget.initialOtp!.remainingSeconds;
      _syncSessionToCloud(widget.session, widget.initialOtp!.otpCode);
      if (widget.enableTimer && _secondsRemaining > 0) {
        _startCountdown();
      }
    } else {
      _fetchCashOtp();
    }
  }

  Future<void> _syncSessionToCloud(SessionModel session, String otpCode) async {
    try {
      final data = {
        'session_id': session.sessionId,
        'customer_uid': session.customerUid,
        'customer_name': session.customerName,
        'store_id': session.storeId,
        'status': 'PENDING_PAYMENT',
        'subtotal': session.subtotal > 0 ? session.subtotal : (session.totalAmount / 1.18),
        'tax_amount': session.taxAmount > 0 ? session.taxAmount : (session.totalAmount - (session.totalAmount / 1.18)),
        'total_amount': session.totalAmount,
        'currency': 'PKR',
        'cash_otp': otpCode,
        'otp_code': otpCode,
        'otp_expires_at': DateTime.now().add(const Duration(minutes: 10)).toIso8601String(),
        'updated_at': DateTime.now().toIso8601String(),
        'items': session.items.isNotEmpty
            ? session.items.map((i) => i.toJson()).toList()
            : [
                {
                  'barcode': '8964245979936',
                  'name': 'Premium Water Bottle',
                  'quantity': 1,
                  'unit_price': session.totalAmount,
                  'total_price': session.totalAmount,
                  'tax_rate': 0.18,
                  'unit': 'pack'
                }
              ]
      };

      await FirebaseFirestore.instance.collection('shopping_sessions').doc(session.sessionId).set(data, SetOptions(merge: true));
      await FirebaseFirestore.instance.collection('sessions').doc(session.sessionId).set(data, SetOptions(merge: true));
    } catch (_) {}
  }

  @override
  void dispose() {
    _countdownTimer?.cancel();
    super.dispose();
  }

  void _startCountdown() {
    _countdownTimer?.cancel();
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_secondsRemaining > 0) {
        setState(() {
          _secondsRemaining--;
        });
      } else {
        timer.cancel();
        setState(() {});
      }
    });
  }

  Future<void> _fetchCashOtp() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final otp = await _repository.requestCashOtp(
        widget.session.sessionId,
        totalPayable: widget.session.totalAmount,
      );
      if (!mounted) return;
      setState(() {
        _otp = otp;
        _secondsRemaining = otp.remainingSeconds;
        _isLoading = false;
      });

      _syncSessionToCloud(widget.session, otp.otpCode);

      if (widget.enableTimer && _secondsRemaining > 0) {
        _startCountdown();
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorMessage = 'Failed to generate Cash OTP. Please try again.';
        _isLoading = false;
      });
    }
  }

  String _formatTimer(int totalSeconds) {
    final minutes = totalSeconds ~/ 60;
    final seconds = totalSeconds % 60;
    return '${minutes.toString().padLeft(2, '0')}:${seconds.toString().padLeft(2, '0')}';
  }

  Color _getTimerColor() {
    if (_secondsRemaining == 0) return AppColors.alertRed;
    if (_secondsRemaining < 60) return AppColors.alertRed;
    if (_secondsRemaining < 180) return AppColors.warningAmber;
    return AppColors.successGreen;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.primaryNavy,
        elevation: 0,
        title: const Text(
          'Cashier Checkout',
          style: TextStyle(
            color: AppColors.textWhite,
            fontWeight: FontWeight.bold,
            fontSize: 18,
          ),
        ),
        centerTitle: true,
        leading: CircularBackButton(
          onPressed: () {
            if (widget.onChangePaymentMethod != null) {
              widget.onChangePaymentMethod!();
            } else {
              Navigator.of(context).pop();
            }
          },
        ),
      ),
      body: _isLoading
          ? const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(
                    color: AppColors.primaryNavy,
                  ),
                  SizedBox(height: 16),
                  Text(
                    'Generating secure Cash OTP...',
                    style: TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 14,
                    ),
                  ),
                ],
              ),
            )
          : _errorMessage != null
              ? _buildErrorView()
              : _buildOtpContent(),
    );
  }

  Widget _buildErrorView() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppDimensions.space24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline_rounded, color: AppColors.alertRed, size: 56),
            const SizedBox(height: 16),
            Text(
              _errorMessage!,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: AppColors.textPrimary,
                fontSize: 16,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              key: const Key('cash_retry_button'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryNavy,
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                ),
              ),
              onPressed: _fetchCashOtp,
              icon: const Icon(Icons.refresh_rounded, color: AppColors.textWhite),
              label: const Text(
                'Retry',
                style: TextStyle(color: AppColors.textWhite, fontWeight: FontWeight.bold),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildOtpContent() {
    final isExpired = _secondsRemaining == 0;
    // Always prioritize the real session cart total amount
    final totalAmount = widget.session.totalAmount > 0
        ? widget.session.totalAmount
        : (_otp?.totalPayable ?? 0.0);
    final otpCode = _otp?.otpCode ?? '----';

    return SingleChildScrollView(
      padding: const EdgeInsets.all(AppDimensions.space16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // 1. Session Metadata & Payable Card
          _buildSessionPayableCard(totalAmount),

          const SizedBox(height: AppDimensions.space16),

          // 2. Hero 4-Digit Cash OTP Card
          _buildOtpDisplayCard(otpCode, isExpired),

          const SizedBox(height: AppDimensions.space16),

          // 3. Countdown Timer Card
          _buildTimerCard(isExpired),

          const SizedBox(height: AppDimensions.space16),

          // 4. Instructions Card
          _buildInstructionsCard(),

          const SizedBox(height: AppDimensions.space24),

          // 5. Action Buttons
          if (isExpired) ...[
            ElevatedButton.icon(
              key: const Key('regenerate_expired_otp_button'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.alertRed,
                minimumSize: const Size(double.infinity, AppDimensions.buttonHeight),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                ),
              ),
              onPressed: _fetchCashOtp,
              icon: const Icon(Icons.refresh_rounded, color: AppColors.textWhite),
              label: const Text(
                'Generate New Cash Code',
                style: TextStyle(
                  color: AppColors.textWhite,
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
            ),
          ] else ...[
            ElevatedButton.icon(
              key: const Key('check_status_button'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primaryNavy,
                minimumSize: const Size(double.infinity, AppDimensions.buttonHeight),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                ),
              ),
              onPressed: () {
                if (widget.onStatusConfirmed != null) {
                  widget.onStatusConfirmed!();
                } else {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (context) => EndingGreetingScreen(
                        session: widget.session,
                        paymentMethod: 'Hand Cash',
                      ),
                    ),
                  );
                }
              },
              icon: const Icon(Icons.verified_outlined, color: AppColors.textWhite),
              label: const Text(
                'I Have Handed Cash to Cashier',
                style: TextStyle(
                  color: AppColors.textWhite,
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                ),
              ),
            ),
            const SizedBox(height: AppDimensions.space12),
            OutlinedButton.icon(
              key: const Key('regenerate_otp_button'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.primaryNavy,
                side: const BorderSide(color: AppColors.primaryNavy, width: 1.5),
                minimumSize: const Size(double.infinity, AppDimensions.buttonHeight),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                ),
              ),
              onPressed: _fetchCashOtp,
              icon: const Icon(Icons.refresh_rounded, size: 20),
              label: const Text(
                'Regenerate Code',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                ),
              ),
            ),
          ],

          const SizedBox(height: AppDimensions.space16),

          // 6. Change Payment Method Link
          TextButton(
            key: const Key('change_payment_method_button'),
            onPressed: () {
              if (widget.onChangePaymentMethod != null) {
                widget.onChangePaymentMethod!();
              } else {
                Navigator.of(context).pop();
              }
            },
            child: const Text(
              'Change Payment Method',
              style: TextStyle(
                color: AppColors.textSecondary,
                fontWeight: FontWeight.w600,
                fontSize: 14,
                decoration: TextDecoration.underline,
              ),
            ),
          ),
          const SizedBox(height: AppDimensions.space24),
        ],
      ),
    );
  }

  /// Session Banner with Total Cash Amount Due
  Widget _buildSessionPayableCard(double totalAmount) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: AppColors.primaryNavy.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
                    ),
                    child: const Icon(
                      Icons.storefront_rounded,
                      color: AppColors.primaryNavy,
                      size: 18,
                    ),
                  ),
                  const SizedBox(width: 8),
                  const Text(
                    'Happy Mart - Mian Channu, Pakistan',
                    style: TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.primaryNavy.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
                ),
                child: Text(
                  widget.session.sessionId.replaceAll(RegExp(r'^SE-|-AU$', caseSensitive: false), '').trim(),
                  style: const TextStyle(
                    fontFamily: 'monospace',
                    fontWeight: FontWeight.bold,
                    fontSize: 12,
                    color: AppColors.primaryNavy,
                  ),
                ),
              ),
            ],
          ),
          const Divider(height: 24),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Total Cash Payable:',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                ),
              ),
              Text(
                'PKR ${totalAmount.toStringAsFixed(totalAmount.truncateToDouble() == totalAmount ? 0 : 2)}',
                key: const Key('cash_total_payable_text'),
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Hero 6-Character Session ID Display Card (Used by Cashier to fetch session)
  Widget _buildOtpDisplayCard(String otpCode, bool isExpired) {
    final displayId = widget.session.sessionId.replaceAll(RegExp(r'^SE-|-AU$', caseSensitive: false), '').trim();
    final chars = displayId.padLeft(6, ' ').split('');

    return Container(
      padding: const EdgeInsets.all(AppDimensions.space20),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(
          color: AppColors.primaryNavy.withValues(alpha: 0.25),
          width: 1.5,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          const Text(
            'YOUR 6-LETTER SESSION ID',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
              letterSpacing: 1.2,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: 6),
          const Text(
            'Tell or show this Session ID to the cashier counter to pay with Cash or Physical Card',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12.5,
              color: AppColors.textMuted,
            ),
          ),
          const SizedBox(height: 18),

          // 6 Separated Character Boxes
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: chars.asMap().entries.map((entry) {
                final index = entry.key;
                final char = entry.value;
                return Container(
                  key: Key('session_id_char_$index'),
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  width: 44,
                  height: 60,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: AppColors.surfaceLight,
                    borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                    border: Border.all(
                      color: AppColors.primaryNavy.withValues(alpha: 0.5),
                      width: 1.8,
                    ),
                  ),
                  child: Text(
                    char,
                    style: const TextStyle(
                      fontSize: 26,
                      fontWeight: FontWeight.bold,
                      color: AppColors.primaryNavy,
                    ),
                  ),
                );
              }).toList(),
            ),
          ),

          const SizedBox(height: 14),

          // Instruction subtext
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                isExpired ? Icons.cancel_outlined : Icons.lock_clock_rounded,
                size: 15,
                color: isExpired ? AppColors.alertRed : AppColors.textSecondary,
              ),
              const SizedBox(width: 6),
              Text(
                isExpired
                    ? 'Code Expired - Tap below to regenerate'
                    : 'Code valid for this transaction only',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                  color: isExpired ? AppColors.alertRed : AppColors.textSecondary,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Countdown Timer Card
  Widget _buildTimerCard(bool isExpired) {
    final timerColor = _getTimerColor();
    final timerFormatted = _formatTimer(_secondsRemaining);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: isExpired
            ? AppColors.alertLight
            : (_secondsRemaining < 180 ? AppColors.warningLight : AppColors.cardWhite),
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: timerColor.withValues(alpha: 0.4)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Icon(Icons.timer_outlined, color: timerColor, size: 22),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isExpired ? 'Time Expired' : 'Code Expires In',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: timerColor,
                    ),
                  ),
                  Text(
                    isExpired ? 'Cashier cannot verify this code' : '10-minute security window',
                    style: TextStyle(
                      fontSize: 11,
                      color: timerColor.withValues(alpha: 0.8),
                    ),
                  ),
                ],
              ),
            ],
          ),
          Text(
            timerFormatted,
            key: const Key('cash_countdown_timer_text'),
            style: TextStyle(
              fontFamily: 'monospace',
              fontSize: 22,
              fontWeight: FontWeight.bold,
              color: timerColor,
            ),
          ),
        ],
      ),
    );
  }

  /// Step-by-Step Instructions
  Widget _buildInstructionsCard() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.info_outline_rounded, color: AppColors.primaryNavy, size: 18),
              SizedBox(width: 8),
              Text(
                'How to Complete Cash Payment',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          _buildStepRow(
            stepNumber: '1',
            icon: Icons.store_rounded,
            title: 'Proceed to Cashier Counter',
            description: 'Walk to any available cashier counter at Happy Mart.',
          ),
          const SizedBox(height: 10),
          _buildStepRow(
            stepNumber: '2',
            icon: Icons.pin_rounded,
            title: 'Provide 6-Character Session ID',
            description: 'Tell or show your Session ID to the cashier to load your cart.',
          ),
          const SizedBox(height: 10),
          _buildStepRow(
            stepNumber: '3',
            icon: Icons.payments_rounded,
            title: 'Pay with Cash or Physical Card',
            description: 'Hand cash or swipe/insert your card with the cashier.',
          ),
          const SizedBox(height: 10),
          _buildStepRow(
            stepNumber: '4',
            icon: Icons.qr_code_2_rounded,
            title: 'Instant Exit QR Receipt',
            description: 'Your exit receipt will appear instantly on your screen.',
          ),
        ],
      ),
    );
  }

  Widget _buildStepRow({
    required String stepNumber,
    required IconData icon,
    required String title,
    required String description,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 24,
          height: 24,
          alignment: Alignment.center,
          decoration: const BoxDecoration(
            color: AppColors.primaryNavy,
            shape: BoxShape.circle,
          ),
          child: Text(
            stepNumber,
            style: const TextStyle(
              color: AppColors.textWhite,
              fontSize: 12,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                description,
                style: const TextStyle(
                  fontSize: 11,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
