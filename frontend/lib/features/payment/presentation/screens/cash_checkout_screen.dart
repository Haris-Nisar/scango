import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../session/data/models/session_model.dart';
import '../../../session/presentation/screens/payment_processing_waiting_screen.dart';

class CashCheckoutScreen extends StatelessWidget {
  final SessionModel session;
  final String? tender;
  final VoidCallback? onChangePaymentMethod;
  final VoidCallback? onStatusConfirmed;

  static const Color brandNavy = Color(0xFF1A3D63);

  const CashCheckoutScreen({
    super.key,
    required this.session,
    this.tender,
    this.onChangePaymentMethod,
    this.onStatusConfirmed,
  });

  double get _effectiveTotal {
    if (session.totalAmount > 0) return session.totalAmount;
    if (session.subtotal > 0) return session.subtotal + session.taxAmount;
    if (session.items.isNotEmpty) {
      return session.items.fold(0.0, (acc, it) => acc + it.totalPrice);
    }
    return session.totalAmount;
  }

  String get _cashierCode {
    final match = RegExp(r'^SE-(\d{6})-AU$').firstMatch(session.sessionId);
    return match?.group(1) ?? session.sessionId;
  }

  @override
  Widget build(BuildContext context) {
    final method = tender ?? 'Cash or physical card';
    final now = session.updatedAt ?? session.createdAt ?? DateTime.now();
    final dateStr = DateFormat('MMM dd, yyyy • hh:mm a').format(now);
    final total = _effectiveTotal;
    final cashierCode = _cashierCode;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: brandNavy,
        elevation: 0,
        centerTitle: true,
        leading: CircularBackButton(
          onPressed: onChangePaymentMethod ?? () => Navigator.maybePop(context),
        ),
        title: const Text(
          'Pay at the counter',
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
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Thermal Receipt Slip Card
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 22),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: Colors.black26, width: 1.2),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.05),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Center(
                      child: Text(
                        'HAPPY MART',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 1.4,
                          color: brandNavy,
                        ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Center(
                      child: Text(
                        dateStr,
                        style: const TextStyle(fontSize: 11.5, color: Colors.black54),
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Prominent Cashier Code & Session ID Box for Cashier Lookup
                    Container(
                      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 14),
                      decoration: BoxDecoration(
                        color: brandNavy.withValues(alpha: 0.06),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: brandNavy.withValues(alpha: 0.25)),
                      ),
                      child: Column(
                        children: [
                          const Text(
                            'SESSION ID',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 0.8,
                              color: Colors.black54,
                            ),
                          ),
                          const SizedBox(height: 4),
                          SelectableText(
                            session.sessionId,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              fontSize: 28,
                              fontWeight: FontWeight.bold,
                              letterSpacing: 3,
                              color: brandNavy,
                            ),
                          ),
                          if (cashierCode != session.sessionId) ...[
                            const SizedBox(height: 6),
                            Text(
                              'Tell cashier code: $cashierCode',
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: brandNavy,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    _buildDashedLine(),
                    const SizedBox(height: 12),

                    _buildMetaRow('Shopper', session.customerName),
                    const SizedBox(height: 6),
                    _buildMetaRow('Payment Method', method),
                    const SizedBox(height: 12),
                    _buildDashedLine(),
                    const SizedBox(height: 12),

                    if (session.items.isNotEmpty) ...[
                      const Row(
                        children: [
                          Expanded(
                            flex: 5,
                            child: Text(
                              'Item',
                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.black87),
                            ),
                          ),
                          Expanded(
                            flex: 2,
                            child: Text(
                              'Qty',
                              textAlign: TextAlign.center,
                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.black87),
                            ),
                          ),
                          Expanded(
                            flex: 3,
                            child: Text(
                              'Price',
                              textAlign: TextAlign.right,
                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.black87),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      ...session.items.map(
                        (item) => Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            children: [
                              Expanded(
                                flex: 5,
                                child: Text(
                                  item.name,
                                  style: const TextStyle(fontSize: 12.5, color: Colors.black87),
                                ),
                              ),
                              Expanded(
                                flex: 2,
                                child: Text(
                                  '${item.quantity}',
                                  textAlign: TextAlign.center,
                                  style: const TextStyle(fontSize: 12.5, color: Colors.black87),
                                ),
                              ),
                              Expanded(
                                flex: 3,
                                child: Text(
                                  'PKR ${item.totalPrice.toStringAsFixed(2)}',
                                  textAlign: TextAlign.right,
                                  style: const TextStyle(fontSize: 12.5, color: Colors.black87),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      _buildDashedLine(),
                      const SizedBox(height: 12),
                    ],

                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Total Amount',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                        Text(
                          'PKR ${total.toStringAsFixed(2)}',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: brandNavy,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'The cashier will look up your bill by Session ID and confirm payment after receiving cash or card.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: Colors.black54, height: 1.35),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // 1. Handed Cash to Cashier Button
              SizedBox(
                height: 48,
                child: ElevatedButton(
                  key: const Key('handed_cash_button'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: brandNavy,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  onPressed: onStatusConfirmed ??
                      () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => PaymentProcessingWaitingScreen(
                                sessionId: session.sessionId,
                                initialSession: session,
                              ),
                            ),
                          ),
                  child: const Text(
                    'Handed Cash to Cashier',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                ),
              ),

              const SizedBox(height: 12),

              // 2. Cancel Button
              SizedBox(
                height: 48,
                child: OutlinedButton(
                  key: const Key('cancel_cash_checkout_button'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.red.shade700,
                    side: BorderSide(color: Colors.red.shade400, width: 1.3),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  onPressed: onChangePaymentMethod ?? () => Navigator.maybePop(context),
                  child: const Text(
                    'Cancel',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMetaRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 12.5, color: Colors.black54),
        ),
        Text(
          value,
          style: const TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: Colors.black87,
          ),
        ),
      ],
    );
  }

  Widget _buildDashedLine() {
    return LayoutBuilder(
      builder: (context, constraints) {
        final dashCount = (constraints.constrainWidth() / 8).floor();
        return Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: List.generate(
            dashCount,
            (_) => const SizedBox(
              width: 4,
              height: 1,
              child: DecoratedBox(
                decoration: BoxDecoration(color: Colors.black26),
              ),
            ),
          ),
        );
      },
    );
  }
}
