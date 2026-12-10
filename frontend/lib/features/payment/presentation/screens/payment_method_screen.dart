import 'package:material_ui/material_ui.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../session/presentation/screens/payment_processing_waiting_screen.dart';
import '../../data/repositories/payment_repository.dart';
import 'cash_checkout_screen.dart';
import '../../data/models/payment_method_option.dart';
import '../../../session/data/models/session_model.dart';

/// Screen: Select Payment Method (Matching Image 1 Panels 2 & 3)
class PaymentMethodScreen extends StatefulWidget {
  final SessionModel session;
  final void Function(String method)? onPay;
  final VoidCallback? onBack;

  static const Color brandNavy = Color(0xFF1A3D63);

  const PaymentMethodScreen({
    super.key,
    required this.session,
    this.onPay,
    this.onBack,
  });

  @override
  State<PaymentMethodScreen> createState() => _PaymentMethodScreenState();
}

class _PaymentMethodScreenState extends State<PaymentMethodScreen> {
  String? _selectedMethod = 'JazzCash'; // default to saved JazzCash as shown in Panel 3

  final _walletNumber = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _walletNumber.dispose();
    super.dispose();
  }

  Future<void> _pay() async {
    if (_submitting || _selectedMethod == null) return;
    if (_selectedMethod != 'Cash' && _selectedMethod != 'Card' && !RegExp(r'^03[0-9]{9}$').hasMatch(_walletNumber.text.trim())) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enter an 11-digit wallet number starting with 03.')));
      return;
    }
    if (widget.onPay != null) {
      widget.onPay!(_selectedMethod!);
      return;
    }
    if (_selectedMethod == 'Cash' || _selectedMethod == 'Card') {
      await Navigator.push(context, MaterialPageRoute(builder: (_) => CashCheckoutScreen(session: widget.session, tender: _selectedMethod == 'Card' ? 'Physical card' : 'Cash')));
      return;
    }
    final channel = switch (_selectedMethod) {
      'JazzCash' => PaymentChannel.savedJazzCash,
      'EasyPaisa' => PaymentChannel.easyPaisa,
      _ => null,
    };
    if (channel == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('This payment method is unavailable.')));
      return;
    }
    setState(() => _submitting = true);
    try {
      await DefaultPaymentRepository().initiateOnlinePayment(sessionId: widget.session.sessionId,
          channel: channel, mobileNumber: _walletNumber.text.trim());
      if (!mounted) return;
      await Navigator.push(context, MaterialPageRoute(builder: (_) => PaymentProcessingWaitingScreen(
          sessionId: widget.session.sessionId, initialSession: widget.session)));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Payment could not be initiated: $e')));
    } finally {
      if (mounted) setState(() => _submitting = false);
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
        title: const Text(
          'Select Payment Method',
          style: TextStyle(
            color: Colors.white,
            fontSize: 18.0,
            fontWeight: FontWeight.bold,
          ),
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
                'Mobile wallet',
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 10),

              // Saved JazzCash Card
              _buildPaymentOptionCard(
                title: 'JazzCash',
                methodKey: 'JazzCash',
                customLeading: _buildJazzCashLogo(),
              ),

              const SizedBox(height: 22),

              // 2. Other Payment Method
              const Text(
                'Other payment methods',
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 10),

              // Credit / Debit Card
              _buildPaymentOptionCard(
                title: 'Physical card at counter',
                methodKey: 'Card',
                customLeading: _buildCardLogos(),
              ),
              const SizedBox(height: 10),

              // EasyPaisa
              _buildPaymentOptionCard(
                title: 'EasyPaisa',
                methodKey: 'EasyPaisa',
                customLeading: _buildEasyPaisaLogo(),
              ),
              const SizedBox(height: 10),

              // HBL Bank Account
              _buildPaymentOptionCard(
                title: 'HBL Bank Account',
                methodKey: 'HBL', available: false,
                customLeading: _buildHblLogo(),
              ),
              const SizedBox(height: 10),

              // Cash on Delivery / Counter
              _buildPaymentOptionCard(
                title: 'Cash at counter',
                methodKey: 'Cash',
                customLeading: _buildCodLogo(),
              ),

              const SizedBox(height: 28),

              // 3. Bottom Summary Box (Matching Panels 2 & 3)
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
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                        Text(
                          'Rs.${subtotal.toStringAsFixed(2)}',
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                      ],
                    ),
                    if (widget.session.taxAmount > 0)
                      Text('Included tax: Rs.${widget.session.taxAmount.toStringAsFixed(2)}'),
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
                          'Rs.${total.toStringAsFixed(2)}',
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    if (_selectedMethod == 'JazzCash' || _selectedMethod == 'EasyPaisa')
                      TextField(controller: _walletNumber, keyboardType: TextInputType.phone,
                        decoration: const InputDecoration(labelText: 'Wallet mobile number')),
                    // Activate & Pay Button
                    GestureDetector(
                      key: const Key('activate_and_pay_button'),
                      onTap: isSelected && !_submitting ? _pay : null,
                      child: Container(
                        height: 46,
                        width: double.infinity,
                        decoration: BoxDecoration(
                          color: isSelected ? brandNavy : Colors.white,
                          borderRadius: BorderRadius.circular(10),
                          border: isSelected
                              ? null
                              : Border.all(color: Colors.black26, width: 1.2),
                          boxShadow: isSelected
                              ? [
                                  BoxShadow(
                                    color: brandNavy.withValues(alpha: 0.3),
                                    blurRadius: 6,
                                    offset: const Offset(0, 2),
                                  ),
                                ]
                              : null,
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          'Activate & Pay',
                          style: TextStyle(
                            color: isSelected ? Colors.white : Colors.black87,
                            fontSize: 14.5,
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
    bool available = true,
  }) {
    final isSelected = _selectedMethod == methodKey;

    return GestureDetector(
      onTap: !available || _submitting ? null : () {
        setState(() {
          _selectedMethod = isSelected ? null : methodKey;
        });
      },
      child: Container(
        height: 52,
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? brandNavy : Colors.black26,
            width: isSelected ? 1.4 : 1.0,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          children: [
            SizedBox(
              width: 44,
              child: customLeading,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                title,
                style: const TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
            ),
            if (!available) const Text('Unavailable') else Container(
              width: 18,
              height: 18,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(
                  color: isSelected ? const Color(0xFF1E88E5) : Colors.black38,
                  width: 1.8,
                ),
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
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
      decoration: BoxDecoration(
        color: const Color(0xFFD32F2F),
        borderRadius: BorderRadius.circular(4),
      ),
      child: const Text(
        'JC',
        textAlign: TextAlign.center,
        style: TextStyle(
          color: Colors.yellow,
          fontWeight: FontWeight.w900,
          fontSize: 11,
          fontStyle: FontStyle.italic,
        ),
      ),
    );
  }

  Widget _buildCardLogos() {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 18,
          height: 12,
          decoration: BoxDecoration(
            color: const Color(0xFF1A1F71),
            borderRadius: BorderRadius.circular(2),
          ),
          alignment: Alignment.center,
          child: const Text(
            'VISA',
            style: TextStyle(
              color: Colors.white,
              fontSize: 5,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
        const SizedBox(width: 3),
        Container(
          width: 16,
          height: 12,
          decoration: BoxDecoration(
            color: const Color(0xFFEB001B),
            borderRadius: BorderRadius.circular(2),
          ),
        ),
      ],
    );
  }

  Widget _buildEasyPaisaLogo() {
    return Container(
      width: 22,
      height: 22,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: const Color(0xFF4CAF50), width: 3.5),
      ),
    );
  }

  Widget _buildHblLogo() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
      decoration: BoxDecoration(
        color: const Color(0xFF00695C),
        borderRadius: BorderRadius.circular(3),
      ),
      child: const Text(
        'HBL',
        style: TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.bold,
          fontSize: 8,
        ),
      ),
    );
  }

  Widget _buildCodLogo() {
    return const Icon(
      Icons.payments_rounded,
      color: Color(0xFFE57373),
      size: 20,
    );
  }
}
