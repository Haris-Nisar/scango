import 'package:material_ui/material_ui.dart';

import '../../../../core/widgets/circular_back_button.dart';
import '../../../../core/widgets/session_title.dart';
import '../../../session/data/models/session_model.dart';
import '../../../session/presentation/screens/payment_processing_waiting_screen.dart';
import '../../data/models/payment_method_option.dart';
import '../../data/repositories/payment_repository.dart';
import 'cash_checkout_screen.dart';

/// Screen: Select Payment Method (Matching Image 1 Panels 2 & 3)
class PaymentMethodScreen extends StatefulWidget {
  final SessionModel session;
  final void Function(String method)? onPay;
  final VoidCallback? onBack;
  final PaymentRepository? paymentRepository;

  static const Color brandNavy = Color(0xFF1A3D63);

  const PaymentMethodScreen({
    super.key,
    required this.session,
    this.onPay,
    this.onBack,
    this.paymentRepository,
  });

  @override
  State<PaymentMethodScreen> createState() => _PaymentMethodScreenState();
}

class _PaymentMethodScreenState extends State<PaymentMethodScreen> {
  String? _selectedMethod;
  bool _paying = false;

  @override
  void dispose() {
    super.dispose();
  }

  Future<void> _pay() async {
    if (_paying) return;
    if (_selectedMethod == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select a payment method first.')),
      );
      return;
    }
    if (widget.onPay != null) {
      widget.onPay!(_selectedMethod!);
      return;
    }
    final method = _selectedMethod!;
    if (method == 'Cash') {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => CashCheckoutScreen(session: widget.session),
        ),
      );
      return;
    }
    await _payOnline(method);
  }

  // Demo gateway: every online method settles immediately in the sandbox.
  static const _channels = {
    'JazzCash': (PaymentChannel.savedJazzCash, '03221234141'),
    'EasyPaisa': (PaymentChannel.easyPaisa, '03451234111'),
    'Card': (PaymentChannel.creditDebitCard, ''),
    'HBL': (PaymentChannel.hblBank, ''),
  };

  Future<void> _payOnline(String method) async {
    final (channel, mobile) = _channels[method]!;
    final navigator = Navigator.of(context);
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _paying = true);
    try {
      final repository = widget.paymentRepository ?? DefaultPaymentRepository();
      final result = await repository.initiateOnlinePayment(
        sessionId: widget.session.sessionId,
        channel: channel,
        mobileNumber: mobile,
      );
      if (!mounted) return;
      if (result['status'] == 'FAILED') {
        messenger.showSnackBar(
          SnackBar(
            content: Text(
              (result['error_message'] ??
                      'Payment was declined. Please try again.')
                  .toString(),
            ),
          ),
        );
        return;
      }
      messenger.showSnackBar(
        const SnackBar(content: Text('Payment successful')),
      );
      navigator.pushReplacement(
        MaterialPageRoute(
          builder: (_) => PaymentProcessingWaitingScreen(
            sessionId: widget.session.sessionId,
            initialSession: widget.session,
          ),
        ),
      );
    } catch (error) {
      if (!mounted) return;
      messenger.showSnackBar(
        const SnackBar(
          content: Text('Payment could not be completed. Please try again.'),
        ),
      );
    } finally {
      if (mounted) setState(() => _paying = false);
    }
  }

  static const Color brandNavy = Color(0xFF1A3D63);

  @override
  Widget build(BuildContext context) {
    final subtotal = widget.session.subtotal;
    final total = widget.session.totalAmount;
    final isSelected = _selectedMethod != null;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: brandNavy,
        elevation: 0,
        centerTitle: true,
        leading: CircularBackButton(
          key: const Key('payment_method_back_button'),
          onPressed: () {
            if (widget.onBack != null) {
              widget.onBack!();
            } else {
              Navigator.of(context).maybePop();
            }
          },
        ),
        title: SessionTitle(
          title: 'Select Payment Method',
          sessionId: widget.session.sessionId,
          titleColor: Colors.white,
          sessionColor: Colors.white70,
          alignment: CrossAxisAlignment.center,
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 1. My Saved Payment Method
              const Text(
                'My Saved Payment Method',
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 10),

              // Saved JazzCash Card
              _buildPaymentOptionCard(
                title: '0322****141',
                methodKey: 'JazzCash',
                centerTitle: true,
                demo: true,
                customLeading: _buildJazzCashLogo(),
              ),

              const SizedBox(height: 22),

              // 2. Other Payment Method
              const Text(
                'Other Payment Method',
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 10),

              // Credit / Debit Card
              _buildPaymentOptionCard(
                title: 'Credit/Debit Card',
                methodKey: 'Card',
                customLeading: _buildCardLogos(),
              ),
              const SizedBox(height: 10),

              // EasyPaisa
              _buildPaymentOptionCard(
                title: 'EasyPaisa',
                methodKey: 'EasyPaisa',
                demo: true,
                customLeading: _buildEasyPaisaLogo(),
              ),
              const SizedBox(height: 10),

              // HBL Bank Account
              _buildPaymentOptionCard(
                title: 'HBL Bank Account',
                methodKey: 'HBL',
                customLeading: _buildHblLogo(),
              ),
              const SizedBox(height: 10),

              // Cash on Delivery
              _buildPaymentOptionCard(
                title: 'Cash on Delivery',
                methodKey: 'Cash',
                customLeading: _buildCodLogo(),
              ),

              const SizedBox(height: 28),

              // 3. Bottom Summary Box
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: brandNavy, width: 1.4),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.04),
                      blurRadius: 8,
                      offset: const Offset(0, 3),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Subtotal',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w500,
                            color: Colors.black87,
                          ),
                        ),
                        Text(
                          'Rs.${subtotal.toStringAsFixed(subtotal % 1 == 0 ? 0 : 2)}',
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w600,
                            color: Colors.black87,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Total Amount',
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                        Text(
                          'Rs.${total.toStringAsFixed(total % 1 == 0 ? 0 : 2)}',
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    // Activate & Pay Button
                    GestureDetector(
                      key: const Key('activate_and_pay_button'),
                      onTap: _pay,
                      child: Container(
                        height: 46,
                        width: double.infinity,
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: isSelected ? brandNavy : Colors.black12,
                            width: 1.2,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.08),
                              blurRadius: 6,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        alignment: Alignment.center,
                        child: _paying
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.2,
                                ),
                              )
                            : const Text(
                                'Activate & Pay',
                                style: TextStyle(
                                  color: brandNavy,
                                  fontSize: 15,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 12),
              const Center(
                child: Text(
                  "T&C's are Applied",
                  style: TextStyle(
                    fontSize: 11.5,
                    color: Colors.black54,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }

  /// Custom Card for Payment Method Row
  Widget _buildPaymentOptionCard({
    required String title,
    required String methodKey,
    required Widget customLeading,
    Widget? subtitleWidget,
    bool centerTitle = false,
    bool demo = false,
  }) {
    final isSelected = _selectedMethod == methodKey;

    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedMethod = isSelected ? null : methodKey;
        });
      },
      child: Container(
        height: subtitleWidget != null ? 58 : 52,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? brandNavy : Colors.black12,
            width: isSelected ? 1.4 : 1.0,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.05),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          children: [
            SizedBox(width: 48, child: Center(child: customLeading)),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: centerTitle
                    ? CrossAxisAlignment.center
                    : CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (demo) ...[
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFFF3CD),
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: const Color(0xFFE0A800)),
                          ),
                          child: const Text(
                            'DEMO',
                            style: TextStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF7A5C00),
                              letterSpacing: .6,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                      ],
                      Flexible(
                        child: Text(
                          title,
                          style: TextStyle(
                            fontSize: centerTitle ? 15 : 13.5,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (subtitleWidget != null) ...[
                    const SizedBox(height: 3),
                    subtitleWidget,
                  ],
                ],
              ),
            ),
            Container(
              width: 18,
              height: 18,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: const Color(0xFF1E88E5), width: 1.6),
              ),
              padding: const EdgeInsets.all(2.5),
              child: isSelected
                  ? Container(
                      decoration: const BoxDecoration(
                        color: Color(0xFF1E88E5),
                        shape: BoxShape.circle,
                      ),
                    )
                  : null,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildJazzCashLogo() {
    return Image.asset(
      'assets/images/jazzcash.png',
      width: 40,
      height: 34,
      fit: BoxFit.contain,
    );
  }

  Widget _buildCardLogos() {
    return Image.asset(
      'assets/images/credit_debit_card.png',
      width: 40,
      height: 30,
      fit: BoxFit.contain,
    );
  }

  Widget _buildEasyPaisaLogo() {
    return Image.asset(
      'assets/images/easypaisa.png',
      width: 34,
      height: 34,
      fit: BoxFit.contain,
    );
  }

  Widget _buildHblLogo() {
    return Image.asset(
      'assets/images/HBL.png',
      width: 42,
      height: 26,
      fit: BoxFit.contain,
    );
  }

  Widget _buildCodLogo() {
    return Image.asset(
      'assets/images/cash_on_delivery.png',
      width: 34,
      height: 30,
      fit: BoxFit.contain,
    );
  }
}
