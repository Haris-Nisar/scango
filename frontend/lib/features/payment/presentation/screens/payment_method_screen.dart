import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/custom_text_field.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../session/data/models/session_model.dart';
import '../../data/models/payment_method_option.dart';
import 'cash_checkout_screen.dart';

/// Screen CUST-16: Payment Selection Screen
/// Reference: UI/Mobile/Payment Method.png & FRONTEND_SPEC.md
///
/// Features:
/// - "Select Payment Method" header with secure checkout indicator.
/// - Saved payment method card (JazzCash 0322****141) with quick select.
/// - Radio-selection list supporting:
///   1. Saved JazzCash Mobile Account
///   2. Credit / Debit Card (Visa, Mastercard, PayPak)
///   3. EasyPaisa Mobile Account
///   4. HBL Bank / 1Link Direct
///   5. Cash at Counter (Cashier Terminal)
/// - Contextual input fields (card details, wallet phone numbers) with validation.
/// - Order Summary card showing Subtotal, 18% FBR GST, and Total Amount in PKR.
/// - Primary sticky CTA button: [Activate & Pay (PKR {total})].
class PaymentMethodScreen extends StatefulWidget {
  final SessionModel session;
  final bool isLoading;
  final void Function(PaymentChannel channel, Map<String, dynamic> data)? onPay;
  final VoidCallback? onBack;

  const PaymentMethodScreen({
    super.key,
    required this.session,
    this.isLoading = false,
    this.onPay,
    this.onBack,
  });

  @override
  State<PaymentMethodScreen> createState() => _PaymentMethodScreenState();
}

class _PaymentMethodScreenState extends State<PaymentMethodScreen> {
  PaymentChannel _selectedChannel = PaymentChannel.savedJazzCash;

  // Controllers for contextual payment forms
  late final TextEditingController _jazzCashPhoneController;
  late final TextEditingController _easyPaisaPhoneController;
  late final TextEditingController _cardNumberController;
  late final TextEditingController _cardHolderController;
  late final TextEditingController _cardExpiryController;
  late final TextEditingController _cardCvvController;
  late final TextEditingController _hblAccountController;

  final _formKey = GlobalKey<FormState>();

  @override
  void initState() {
    super.initState();
    _jazzCashPhoneController = TextEditingController(text: '0322-1234141');
    _easyPaisaPhoneController = TextEditingController(text: '0345-9876543');
    _cardNumberController = TextEditingController(text: '4242 4242 4242 4242');
    _cardHolderController = TextEditingController(text: widget.session.customerName);
    _cardExpiryController = TextEditingController(text: '12/28');
    _cardCvvController = TextEditingController(text: '123');
    _hblAccountController = TextEditingController(text: '1092-79012345-03');
  }

  @override
  void dispose() {
    _jazzCashPhoneController.dispose();
    _easyPaisaPhoneController.dispose();
    _cardNumberController.dispose();
    _cardHolderController.dispose();
    _cardExpiryController.dispose();
    _cardCvvController.dispose();
    _hblAccountController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final options = PaymentMethodOption.defaultOptions;
    final savedOption = options.firstWhere((o) => o.isSaved);
    final otherOptions = options.where((o) => !o.isSaved).toList();

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.cardWhite,
        elevation: 0.5,
        centerTitle: true,
        leading: IconButton(
          key: const Key('payment_method_back_button'),
          icon: const Icon(Icons.arrow_back_ios_new_rounded, color: AppColors.primaryNavy, size: 20),
          tooltip: 'Back',
          onPressed: () {
            if (widget.onBack != null) {
              widget.onBack!();
            } else {
              Navigator.of(context).maybePop();
            }
          },
        ),
        title: const Column(
          children: [
            Text(
              'Select Payment Method',
              style: TextStyle(
                color: AppColors.primaryNavy,
                fontSize: 18.0,
                fontWeight: FontWeight.bold,
              ),
            ),
            Text(
              '100% Encrypted & Secure Checkout',
              style: TextStyle(
                color: AppColors.textMuted,
                fontSize: 11.5,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: const [
          Padding(
            padding: EdgeInsets.only(right: 14.0),
            child: Icon(Icons.shield_outlined, color: AppColors.successGreen, size: 22),
          ),
        ],
      ),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(
            horizontal: AppDimensions.paddingLarge,
            vertical: AppDimensions.paddingMedium,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Session Header Card
              _buildSessionHeaderCard(),

              const SizedBox(height: AppDimensions.space16),

              // Section 1: Saved Payment Method
              const Text(
                'Saved Payment Method',
                style: TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                  letterSpacing: 0.3,
                ),
              ),
              const SizedBox(height: AppDimensions.space8),
              _buildPaymentOptionCard(savedOption),

              const SizedBox(height: AppDimensions.space20),

              // Section 2: Other Payment Methods
              const Text(
                'Other Payment Channels',
                style: TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                  letterSpacing: 0.3,
                ),
              ),
              const SizedBox(height: AppDimensions.space8),
              ...otherOptions.map(_buildPaymentOptionCard),

              const SizedBox(height: AppDimensions.space20),

              // Section 3: Pricing & Tax Breakdown Card
              _buildPricingSummaryCard(),

              const SizedBox(height: AppDimensions.space24),
            ],
          ),
        ),
      ),
      bottomNavigationBar: _buildStickyPayBar(),
    );
  }

  /// Compact Session Metadata Banner
  Widget _buildSessionHeaderCard() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
      decoration: BoxDecoration(
        color: AppColors.primaryNavy.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.primaryNavy.withValues(alpha: 0.15)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              const Icon(Icons.receipt_long_rounded, color: AppColors.primaryNavy, size: 20),
              const SizedBox(width: 8),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Active Session',
                    style: TextStyle(fontSize: 11.0, color: AppColors.textSecondary),
                  ),
                  Text(
                    widget.session.sessionId,
                    style: const TextStyle(
                      fontSize: 13.0,
                      fontWeight: FontWeight.bold,
                      color: AppColors.primaryNavy,
                    ),
                  ),
                ],
              ),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              const Text(
                'Amount Due',
                style: TextStyle(fontSize: 11.0, color: AppColors.textSecondary),
              ),
              Text(
                'PKR ${widget.session.totalAmount.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 14.0,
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

  /// Selectable Payment Option Card with Radio
  Widget _buildPaymentOptionCard(PaymentMethodOption option) {
    final isSelected = _selectedChannel == option.channel;

    return Container(
      margin: const EdgeInsets.only(bottom: AppDimensions.space12),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(
          color: isSelected ? AppColors.primaryNavy : AppColors.borderLight,
          width: isSelected ? 1.8 : 1.0,
        ),
        boxShadow: isSelected
          ? [
              BoxShadow(
                color: AppColors.primaryNavy.withValues(alpha: 0.08),
                blurRadius: 8,
                offset: const Offset(0, 2),
              ),
            ]
          : null,
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        onTap: () {
          setState(() {
            _selectedChannel = option.channel;
          });
        },
        child: Padding(
          padding: const EdgeInsets.all(AppDimensions.paddingMedium),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  // ignore: deprecated_member_use
                  Radio<PaymentChannel>(
                    key: Key('radio_${option.channel.name}'),
                    value: option.channel,
                    // ignore: deprecated_member_use
                    groupValue: _selectedChannel,
                    activeColor: AppColors.primaryNavy,
                    // ignore: deprecated_member_use
                    onChanged: (val) {
                      if (val != null) {
                        setState(() {
                          _selectedChannel = val;
                        });
                      }
                    },
                  ),
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: option.iconColor.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(option.icon, color: option.iconColor, size: 20),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                option.title,
                                style: const TextStyle(
                                  fontSize: 14.0,
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                            ),
                            if (option.badgeText != null) ...[
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: option.isSaved
                                      ? AppColors.successLight
                                      : AppColors.warningLight,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  option.badgeText!,
                                  style: TextStyle(
                                    fontSize: 9.5,
                                    fontWeight: FontWeight.bold,
                                    color: option.isSaved
                                        ? AppColors.successGreen
                                        : AppColors.warningAmber,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          option.subtitle,
                          style: const TextStyle(
                            fontSize: 12.0,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              // Expandable Channel-Specific Form Inputs
              if (isSelected) ...[
                const SizedBox(height: 10),
                const Divider(height: 1, color: AppColors.borderLight),
                const SizedBox(height: 12),
                _buildChannelSpecificForm(option.channel),
              ],
            ],
          ),
        ),
      ),
    );
  }

  /// Context-aware input form based on active selection
  Widget _buildChannelSpecificForm(PaymentChannel channel) {
    switch (channel) {
      case PaymentChannel.savedJazzCash:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'JazzCash Wallet Direct Debit',
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: AppColors.primaryNavy),
            ),
            const SizedBox(height: 4),
            const Text(
              'A prompt will be dispatched to your phone (0322-1234141). Authorize the debit using your 4-digit MPIN.',
              style: TextStyle(fontSize: 11.5, color: AppColors.textSecondary),
            ),
            const SizedBox(height: 8),
            CustomTextField(
              controller: _jazzCashPhoneController,
              label: 'Mobile Wallet Number',
              hintText: '03XX-XXXXXXX',
              prefixIcon: const Icon(Icons.phone_android_rounded, size: 18),
              validator: (v) => v == null || v.isEmpty ? 'Phone number required' : null,
            ),
          ],
        );

      case PaymentChannel.creditDebitCard:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Card Details',
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: AppColors.primaryNavy),
            ),
            const SizedBox(height: 8),
            CustomTextField(
              controller: _cardNumberController,
              label: 'Card Number',
              hintText: '4242 4242 4242 4242',
              prefixIcon: const Icon(Icons.credit_card_rounded, size: 18),
              validator: (v) => v == null || v.isEmpty ? 'Card number required' : null,
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: CustomTextField(
                    controller: _cardExpiryController,
                    label: 'Expiry',
                    hintText: 'MM/YY',
                    prefixIcon: const Icon(Icons.calendar_today_rounded, size: 16),
                    validator: (v) => v == null || v.isEmpty ? 'Required' : null,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: CustomTextField(
                    controller: _cardCvvController,
                    label: 'CVV',
                    hintText: '123',
                    prefixIcon: const Icon(Icons.lock_rounded, size: 16),
                    obscureText: true,
                    validator: (v) => v == null || v.isEmpty ? 'Required' : null,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            CustomTextField(
              controller: _cardHolderController,
              label: 'Cardholder Name',
              hintText: 'Muhammad Salman',
              prefixIcon: const Icon(Icons.person_outline_rounded, size: 18),
              validator: (v) => v == null || v.isEmpty ? 'Name required' : null,
            ),
          ],
        );

      case PaymentChannel.easyPaisa:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'EasyPaisa Mobile Account Number',
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: AppColors.primaryNavy),
            ),
            const SizedBox(height: 4),
            const Text(
              'Ensure your EasyPaisa account has sufficient balance. An in-app approval or USSD PIN prompt will trigger instantly.',
              style: TextStyle(fontSize: 11.5, color: AppColors.textSecondary),
            ),
            const SizedBox(height: 8),
            CustomTextField(
              controller: _easyPaisaPhoneController,
              label: 'EasyPaisa Number',
              hintText: '0345-XXXXXXX',
              prefixIcon: const Icon(Icons.phone_iphone_rounded, size: 18),
              validator: (v) => v == null || v.isEmpty ? 'Mobile number required' : null,
            ),
          ],
        );

      case PaymentChannel.hblBank:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'HBL / 1Link Direct Account Debit',
              style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold, color: AppColors.primaryNavy),
            ),
            const SizedBox(height: 4),
            const Text(
              'Enter your 14-digit HBL account number to initiate secure 1Link checkout verification.',
              style: TextStyle(fontSize: 11.5, color: AppColors.textSecondary),
            ),
            const SizedBox(height: 8),
            CustomTextField(
              controller: _hblAccountController,
              label: 'HBL Account Number',
              hintText: 'XXXX-XXXXXXXX-XX',
              prefixIcon: const Icon(Icons.account_balance_rounded, size: 18),
              validator: (v) => v == null || v.isEmpty ? 'Account number required' : null,
            ),
          ],
        );

      case PaymentChannel.cashAtCounter:
        return Container(
          padding: const EdgeInsets.all(AppDimensions.paddingMedium),
          decoration: BoxDecoration(
            color: AppColors.warningLight,
            borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
            border: Border.all(color: AppColors.warningAmber.withValues(alpha: 0.3)),
          ),
          child: const Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.info_outline_rounded, color: AppColors.warningAmber, size: 20),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Selecting Cash at Counter generates a 10-minute Cash OTP. You can present this code at any staffed checkout workstation to pay physically.',
                  style: TextStyle(fontSize: 12.0, color: AppColors.textPrimary, height: 1.3),
                ),
              ),
            ],
          ),
        );
    }
  }

  /// Pricing & Tax Breakdown Card
  Widget _buildPricingSummaryCard() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingLarge),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'Payment Breakdown',
            style: TextStyle(
              fontSize: 15.0,
              fontWeight: FontWeight.bold,
              color: AppColors.primaryNavy,
            ),
          ),
          const SizedBox(height: AppDimensions.space12),
          _buildSummaryRow('Cart Subtotal', 'PKR ${widget.session.subtotal.toStringAsFixed(0)}'),
          const SizedBox(height: 6),
          _buildSummaryRow('FBR Sales Tax (18% GST)', 'PKR ${widget.session.taxAmount.toStringAsFixed(0)}'),
          const SizedBox(height: 6),
          _buildSummaryRow('Gateway Processing Fee', 'FREE (PKR 0)', isGreen: true),
          const Divider(height: 20, thickness: 1, color: AppColors.borderLight),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Total Amount Payable',
                style: TextStyle(
                  fontSize: 15.0,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                ),
              ),
              Text(
                'PKR ${widget.session.totalAmount.toStringAsFixed(0)}',
                key: const Key('payment_total_amount'),
                style: const TextStyle(
                  fontSize: 19.0,
                  fontWeight: FontWeight.w800,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          const Text(
            'T&C\'s and FBR Sales Tax Regulations are Applied.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 11.0,
              color: AppColors.textMuted,
              fontStyle: FontStyle.italic,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryRow(String label, String value, {bool isGreen = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 12.5, color: AppColors.textSecondary),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: 13.0,
            fontWeight: FontWeight.w600,
            color: isGreen ? AppColors.successGreen : AppColors.textPrimary,
          ),
        ),
      ],
    );
  }

  /// Sticky Bottom Action Bar with [Activate & Pay] CTA
  Widget _buildStickyPayBar() {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppDimensions.paddingLarge,
        vertical: AppDimensions.paddingMedium,
      ),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 10,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: PrimaryButton(
          key: const Key('activate_and_pay_button'),
          label: 'Activate & Pay (PKR ${widget.session.totalAmount.toStringAsFixed(0)})',
          icon: const Icon(Icons.lock_outline_rounded, color: AppColors.textWhite, size: 20),
          isLoading: widget.isLoading,
          onPressed: _handlePayNow,
        ),
      ),
    );
  }

  String _getChannelDisplayName(PaymentChannel channel) {
    switch (channel) {
      case PaymentChannel.savedJazzCash:
        return 'JazzCash';
      case PaymentChannel.creditDebitCard:
        return 'Credit/Debit Card';
      case PaymentChannel.easyPaisa:
        return 'EasyPaisa';
      case PaymentChannel.hblBank:
        return 'HBL Direct';
      case PaymentChannel.cashAtCounter:
        return 'Cash Counter';
    }
  }

  void _handlePayNow() {
    if (!(_formKey.currentState?.validate() ?? true)) {
      return;
    }

    final paymentData = <String, dynamic>{
      'channel': _selectedChannel.name,
      'amount': widget.session.totalAmount,
      'session_id': widget.session.sessionId,
    };

    switch (_selectedChannel) {
      case PaymentChannel.savedJazzCash:
        paymentData['phone'] = _jazzCashPhoneController.text;
        break;
      case PaymentChannel.creditDebitCard:
        paymentData['card_number'] = _cardNumberController.text;
        paymentData['card_holder'] = _cardHolderController.text;
        paymentData['expiry'] = _cardExpiryController.text;
        paymentData['cvv'] = _cardCvvController.text;
        break;
      case PaymentChannel.easyPaisa:
        paymentData['phone'] = _easyPaisaPhoneController.text;
        break;
      case PaymentChannel.hblBank:
        paymentData['account_number'] = _hblAccountController.text;
        break;
      case PaymentChannel.cashAtCounter:
        paymentData['flow'] = 'CASH_OTP';
        break;
    }

    if (widget.onPay != null) {
      widget.onPay!(_selectedChannel, paymentData);
    } else {
      _showDefaultPaymentSuccessDialog(_selectedChannel, paymentData);
    }
  }

  void _showDefaultPaymentSuccessDialog(PaymentChannel channel, Map<String, dynamic> data) {
    if (channel == PaymentChannel.cashAtCounter) {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => CashCheckoutScreen(session: widget.session),
        ),
      );
      return;
    }

    final title = 'Payment Initiated';
    final desc = 'Initiated payment of PKR ${widget.session.totalAmount.toStringAsFixed(0)} via ${_getChannelDisplayName(channel)}.';

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusLarge)),
        title: Text(title),
        content: Text(desc),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('OK'),
          ),
        ],
      ),
    );
  }
}
