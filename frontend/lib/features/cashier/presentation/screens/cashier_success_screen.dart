import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';

/// Cashier Confirmation Success Screen (Screen CASH-03)
/// Reference: docs/FRONTEND_SPEC.md Screen CASH-03 & reference/UI/cashier/Final Status.png
class CashierSuccessScreen extends StatefulWidget {
  final String sessionId;
  final double amountSettled;
  final String paymentMethod;
  final double cashReceived;
  final double changeReturned;
  final String? cashierUid;
  final String counterId;
  final bool autoReset;
  final int autoResetSeconds;
  final VoidCallback? onReset;

  const CashierSuccessScreen({
    super.key,
    required this.sessionId,
    required this.amountSettled,
    this.paymentMethod = 'CASH',
    this.cashReceived = 0.0,
    this.changeReturned = 0.0,
    this.cashierUid,
    this.counterId = 'Counter #01',
    this.autoReset = true,
    this.autoResetSeconds = 3,
    this.onReset,
  });

  @override
  State<CashierSuccessScreen> createState() => _CashierSuccessScreenState();
}

class _CashierSuccessScreenState extends State<CashierSuccessScreen> {
  Timer? _timer;
  int _secondsRemaining = 3;

  @override
  void initState() {
    super.initState();
    _secondsRemaining = widget.autoResetSeconds;
    if (widget.autoReset) {
      _startAutoResetTimer();
    }
  }

  void _startAutoResetTimer() {
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) return;
      if (_secondsRemaining <= 1) {
        timer.cancel();
        _handleReset();
      } else {
        setState(() {
          _secondsRemaining--;
        });
      }
    });
  }

  void _handleReset() {
    _timer?.cancel();
    if (widget.onReset != null) {
      widget.onReset!();
    } else {
      Navigator.of(context).popUntil((route) => route.isFirst);
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final cleanId = widget.sessionId.contains('SE-')
        ? '${widget.sessionId.replaceAll('SE-', '').replaceAll('-AU', '')}-SE'
        : widget.sessionId;

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.primaryNavy,
        elevation: 0,
        title: const Text(
          'Payment Status',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
            color: AppColors.textWhite,
          ),
        ),
        automaticallyImplyLeading: false,
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: AppDimensions.space16),
            child: Center(
              child: Text(
                widget.counterId,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textWhite,
                ),
              ),
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(
              horizontal: AppDimensions.space24,
              vertical: AppDimensions.space20,
            ),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 540),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _buildSuccessIllustration(),
                  const SizedBox(height: AppDimensions.space24),
                  _buildSettlementCard(cleanId),
                  const SizedBox(height: AppDimensions.space24),
                  _buildNextCustomerCTA(),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSuccessIllustration() {
    return Column(
      children: [
        Container(
          width: 96,
          height: 96,
          decoration: BoxDecoration(
            color: AppColors.successGreen.withValues(alpha: 0.12),
            shape: BoxShape.circle,
            border: Border.all(
              color: AppColors.successGreen.withValues(alpha: 0.3),
              width: 2,
            ),
          ),
          child: const Center(
            child: Icon(
              Icons.check_circle_rounded,
              color: AppColors.successGreen,
              size: 64,
            ),
          ),
        ),
        const SizedBox(height: AppDimensions.space16),
        const Text(
          'PAYMENT SUCCESSFUL',
          style: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.w800,
            color: AppColors.textPrimary,
            letterSpacing: 0.5,
          ),
        ),
        const SizedBox(height: AppDimensions.space6),
        const Text(
          'Payment Successful - Details Saved in a System',
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: AppColors.textSecondary,
          ),
          textAlign: TextAlign.center,
        ),
      ],
    );
  }

  Widget _buildSettlementCard(String displayId) {
    return Container(
      key: const Key('cashier_settlement_card'),
      padding: const EdgeInsets.all(AppDimensions.space20),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Session ID',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: AppColors.textSecondary,
                ),
              ),
              Text(
                displayId,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
          const Divider(height: AppDimensions.space20),
          _buildRow(
            'Amount Settled',
            'PKR ${widget.amountSettled.toStringAsFixed(2)}',
            isBold: true,
          ),
          const SizedBox(height: AppDimensions.space8),
          if (widget.paymentMethod == 'PHYSICAL_CARD')
            _buildRow('Payment method', 'Physical card')
          else _buildRow(
            'Cash Received',
            'PKR ${(widget.cashReceived > 0 ? widget.cashReceived : widget.amountSettled).toStringAsFixed(2)}',
          ),
          const SizedBox(height: AppDimensions.space8),
          if (widget.paymentMethod == 'CASH') _buildRow(
            'Change Returned',
            'PKR ${widget.changeReturned.toStringAsFixed(2)}',
            valueColor: AppColors.successGreen,
            isBold: true,
          ),
          const Divider(height: AppDimensions.space20),
          Row(
            children: [
              const Icon(
                Icons.qr_code_2,
                color: AppColors.primaryNavy,
                size: 20,
              ),
              const SizedBox(width: AppDimensions.space8),
              Expanded(
                child: Text(
                  'Cryptographic QR exit receipt generated & sent to customer phone.',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                    color: AppColors.textSecondary,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildRow(
    String label,
    String value, {
    bool isBold = false,
    Color? valueColor,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 14,
            color: AppColors.textSecondary,
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: isBold ? 15 : 14,
            fontWeight: isBold ? FontWeight.bold : FontWeight.w500,
            color: valueColor ?? AppColors.textPrimary,
          ),
        ),
      ],
    );
  }

  Widget _buildNextCustomerCTA() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PrimaryButton(
          key: const Key('next_customer_button'),
          label: widget.autoReset
              ? 'Next Customer ($_secondsRemaining s)'
              : 'Next Customer',
          icon: const Icon(Icons.arrow_forward, size: 20),
          onPressed: _handleReset,
        ),
        const SizedBox(height: AppDimensions.space12),
        Center(
          child: Text(
            'Automatically returning to lookup counter in $_secondsRemaining seconds...',
            style: const TextStyle(
              fontSize: 12,
              color: AppColors.textMuted,
            ),
          ),
        ),
      ],
    );
  }
}
