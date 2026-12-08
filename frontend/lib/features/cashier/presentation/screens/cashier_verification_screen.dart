import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../../core/widgets/custom_text_field.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/status_badge.dart';
import '../../../session/data/models/session_model.dart';
import '../../data/repositories/cashier_repository.dart';
import 'cashier_success_screen.dart';

/// Cashier Verification & Related Credentials Screen (Screen CASH-02)
/// Reference: docs/FRONTEND_SPEC.md Screen CASH-02 & reference/UI/cashier/Related Credentials.png
class CashierVerificationScreen extends StatefulWidget {
  final SessionModel session;
  final CashierRepository? repository;
  final String counterId;
  final void Function(Map<String, dynamic>)? onPaymentConfirmed;

  const CashierVerificationScreen({
    super.key,
    required this.session,
    this.repository,
    this.counterId = 'Counter #01',
    this.onPaymentConfirmed,
  });

  @override
  State<CashierVerificationScreen> createState() =>
      _CashierVerificationScreenState();
}

class _CashierVerificationScreenState extends State<CashierVerificationScreen> {
  late final CashierRepository _repository;
  final TextEditingController _otpController = TextEditingController();
  late final TextEditingController _cashTenderedController;
  final _formKey = GlobalKey<FormState>();

  bool _isLoading = false;
  String? _errorMessage;
  double _changeReturned = 0.0;
  bool _itemsExpanded = false;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? DefaultCashierRepository();
    _cashTenderedController = TextEditingController(
      text: widget.session.totalAmount.toStringAsFixed(0),
    );
    _calculateChange();
  }

  @override
  void dispose() {
    _otpController.dispose();
    _cashTenderedController.dispose();
    super.dispose();
  }

  void _calculateChange() {
    final tendered = double.tryParse(_cashTenderedController.text.trim()) ?? 0.0;
    final payable = widget.session.totalAmount;
    setState(() {
      _changeReturned = tendered >= payable ? tendered - payable : 0.0;
    });
  }

  String _formatEndTime(DateTime? dt) {
    if (dt == null) return '1:30 PM';
    final hour = dt.hour == 0 ? 12 : (dt.hour > 12 ? dt.hour - 12 : dt.hour);
    final minute = dt.minute.toString().padLeft(2, '0');
    final period = dt.hour >= 12 ? 'PM' : 'AM';
    return '$hour:$minute $period';
  }

  String get _displaySessionId {
    final id = widget.session.sessionId;
    if (id.startsWith('SE-') && id.endsWith('-AU')) {
      final middle = id.replaceAll('SE-', '').replaceAll('-AU', '');
      return '$middle-SE';
    }
    return id;
  }

  Future<void> _handleConfirmPayment() async {
    setState(() {
      _errorMessage = null;
    });

    final otp = _otpController.text.trim();
    if (!RegExp(r'^[0-9]{4}$').hasMatch(otp)) {
      setState(() => _errorMessage = otp.isEmpty ? 'Please enter customer 4-digit Cash OTP' : 'Cash OTP must be exactly 4 digits');
      return;
    }
    final tendered = double.tryParse(_cashTenderedController.text.trim());
    if (tendered != null && tendered < widget.session.totalAmount) {
      setState(() {
        _errorMessage =
            'Cash received (PKR $tendered) is less than total payable (PKR ${widget.session.totalAmount})';
      });
      return;
    }

    setState(() {
      _isLoading = true;
    });

    try {
      final result = await _repository.verifyCashPayment(
        sessionId: widget.session.sessionId,
        otpCode: otp,
        cashReceived: tendered ?? widget.session.totalAmount,
      );

      setState(() {
        _isLoading = false;
      });

      if (widget.onPaymentConfirmed != null) {
        widget.onPaymentConfirmed!(result);
      }

      if (!mounted) return;

      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => CashierSuccessScreen(
            sessionId: widget.session.sessionId,
            amountSettled: widget.session.totalAmount,
            cashReceived: tendered ?? widget.session.totalAmount,
            changeReturned: _changeReturned,
            counterId: widget.counterId,
          ),
        ),
      );
    } catch (e) {
      setState(() {
        _isLoading = false;
        _errorMessage = e.toString().replaceAll('Exception: ', '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.primaryNavy,
        elevation: 0,
        leading: CircularBackButton(
          onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Related Credentials',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: AppColors.textWhite,
              ),
            ),
            Text(
              'Cashier Terminal • ${widget.counterId}',
              style: TextStyle(
                fontSize: 12,
                color: AppColors.textWhite.withValues(alpha: 0.8),
              ),
            ),
          ],
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(
            horizontal: AppDimensions.space20,
            vertical: AppDimensions.space16,
          ),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 640),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildSessionOverviewHeader(),
                    const SizedBox(height: AppDimensions.space16),
                    _buildCredentialsCard(),
                    const SizedBox(height: AppDimensions.space16),
                    _buildCashTenderCard(),
                    const SizedBox(height: AppDimensions.space16),
                    _buildBasketAccordion(),
                    const SizedBox(height: AppDimensions.space20),
                    if (_errorMessage != null) ...[
                      _buildErrorAlert(),
                      const SizedBox(height: AppDimensions.space16),
                    ],
                    _buildActionButtons(),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSessionOverviewHeader() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Customer: ${widget.session.customerName}',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: AppDimensions.space4),
              Text(
                'Branch: Happy Mart F-7 Markaz, Islamabad',
                style: const TextStyle(
                  fontSize: 12,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          StatusBadge(
            type: widget.session.status == 'PAID'
                ? BadgeType.paid
                : BadgeType.unpaid,
            customText: widget.session.status == 'PAID' ? 'PAID' : 'UNPAID',
          ),
        ],
      ),
    );
  }

  Widget _buildCredentialsCard() {
    return Container(
      key: const Key('cashier_credentials_card'),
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
          const Text(
            'Session Credentials',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: AppColors.primaryNavy,
            ),
          ),
          const SizedBox(height: AppDimensions.space16),
          // 1. Session ID (e.g. 233689-SE)
          _buildCredentialField(
            label: 'Session ID',
            value: _displaySessionId,
            icon: Icons.tag,
            valueKey: const Key('credentials_session_id'),
          ),
          const SizedBox(height: AppDimensions.space12),
          // 2. Amount field (e.g. Rs. 2530)
          _buildCredentialField(
            label: 'Amount',
            value: 'Rs. ${widget.session.totalAmount.toStringAsFixed(0)}',
            subtitle: 'PKR ${widget.session.totalAmount.toStringAsFixed(2)}',
            icon: Icons.payments_outlined,
            isHighlight: true,
            valueKey: const Key('credentials_amount'),
          ),
          const SizedBox(height: AppDimensions.space12),
          // 3. End Time field (e.g. 1:30 PM)
          _buildCredentialField(
            label: 'End Time',
            value: _formatEndTime(widget.session.endTime ?? widget.session.createdAt),
            icon: Icons.access_time,
            valueKey: const Key('credentials_end_time'),
          ),
        ],
      ),
    );
  }

  Widget _buildCredentialField({
    required String label,
    required String value,
    String? subtitle,
    required IconData icon,
    bool isHighlight = false,
    Key? valueKey,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppDimensions.space16,
        vertical: AppDimensions.space12,
      ),
      decoration: BoxDecoration(
        color: isHighlight
            ? AppColors.primaryNavy.withValues(alpha: 0.04)
            : AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(
          color: isHighlight
              ? AppColors.primaryNavy.withValues(alpha: 0.3)
              : AppColors.borderLight,
        ),
      ),
      child: Row(
        children: [
          Icon(
            icon,
            color: isHighlight ? AppColors.primaryNavy : AppColors.textSecondary,
            size: 22,
          ),
          const SizedBox(width: AppDimensions.space12),
          Text(
            label,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: AppColors.textSecondary,
            ),
          ),
          const Spacer(),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                value,
                key: valueKey,
                style: TextStyle(
                  fontSize: isHighlight ? 18 : 15,
                  fontWeight: FontWeight.bold,
                  color: isHighlight ? AppColors.primaryNavy : AppColors.textPrimary,
                ),
              ),
              if (subtitle != null) ...[
                Text(
                  subtitle,
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildCashTenderCard() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space20),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Cash & Physical Card Payment Tender',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: AppColors.primaryNavy,
            ),
          ),
          const SizedBox(height: AppDimensions.space12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: AppColors.primaryNavy.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppColors.primaryNavy.withValues(alpha: 0.2)),
            ),
            child: Row(
              children: [
                const Icon(Icons.check_circle_rounded, color: AppColors.successGreen, size: 20),
                const SizedBox(width: 8),
                Text(
                  'Customer Session ID: ${widget.session.sessionId}',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: AppColors.primaryNavy,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppDimensions.space16),
          CustomTextField(
            key: const Key('cashier_otp_input'), label: 'Customer cash code', hintText: '4-digit code',
            controller: _otpController, keyboardType: TextInputType.number,
          ),
          const SizedBox(height: AppDimensions.space16),
          // Cash Received field
          CustomTextField(
            key: const Key('cashier_tendered_input'),
            label: 'Physical Cash Tendered (PKR)',
            hintText: widget.session.totalAmount.toStringAsFixed(0),
            controller: _cashTenderedController,
            keyboardType: TextInputType.number,
            prefixIcon: const Icon(
              Icons.attach_money,
              color: AppColors.successGreen,
            ),
            onChanged: (_) => _calculateChange(),
          ),
          const SizedBox(height: AppDimensions.space12),
          // Calculated Change Due
          Container(
            padding: const EdgeInsets.all(AppDimensions.space12),
            decoration: BoxDecoration(
              color: AppColors.surfaceLight,
              borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Change Due to Customer:',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textSecondary,
                  ),
                ),
                Text(
                  'PKR ${_changeReturned.toStringAsFixed(2)}',
                  key: const Key('cashier_change_due'),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: AppColors.successGreen,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBasketAccordion() {
    return Material(
      color: AppColors.cardWhite,
      borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
      clipBehavior: Clip.antiAlias,
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          border: Border.all(color: AppColors.borderLight),
        ),
        child: Column(
          children: [
            ListTile(
              title: Text(
                'Itemized Basket (${widget.session.itemCount} items)',
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              trailing: Icon(
                _itemsExpanded ? Icons.expand_less : Icons.expand_more,
                color: AppColors.primaryNavy,
              ),
              onTap: () {
                setState(() {
                  _itemsExpanded = !_itemsExpanded;
                });
              },
            ),
            if (_itemsExpanded) ...[
              const Divider(height: 1),
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: widget.session.items.length,
                separatorBuilder: (context, index) => const Divider(height: 1),
                itemBuilder: (context, index) {
                  final item = widget.session.items[index];
                  return Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppDimensions.space16,
                      vertical: AppDimensions.space8,
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            '${item.name} x${item.quantity}',
                            style: const TextStyle(
                              fontSize: 13,
                              color: AppColors.textPrimary,
                            ),
                          ),
                        ),
                        Text(
                          'PKR ${item.totalPrice.toStringAsFixed(2)}',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildErrorAlert() {
    return Container(
      key: const Key('cashier_verification_error'),
      padding: const EdgeInsets.all(AppDimensions.space12),
      decoration: BoxDecoration(
        color: AppColors.alertLight,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(
          color: AppColors.alertRed.withValues(alpha: 0.3),
        ),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.error_outline,
            color: AppColors.alertRed,
            size: 22,
          ),
          const SizedBox(width: AppDimensions.space12),
          Expanded(
            child: Text(
              _errorMessage!,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w500,
                color: AppColors.alertRed,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButtons() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        PrimaryButton(
          key: const Key('cashier_paid_button'),
          label: 'Paid',
          isLoading: _isLoading,
          icon: const Icon(Icons.check, size: 20),
          onPressed: _isLoading ? null : _handleConfirmPayment,
        ),
        const SizedBox(height: AppDimensions.space12),
        PrimaryButton(
          key: const Key('cashier_cancel_button'),
          label: 'Cancel & Return to Counter',
          isOutlined: true,
          onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}
