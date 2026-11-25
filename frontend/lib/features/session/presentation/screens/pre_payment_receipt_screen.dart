import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../../payment/presentation/screens/payment_method_screen.dart';
import '../../../receipt/presentation/screens/ending_greeting_screen.dart';
import '../../data/models/session_model.dart';

/// Screen: Receipt / Thermal Bill Slip (Matching Image 1 Panel 1: Receipt)
class PrePaymentReceiptScreen extends StatelessWidget {
  final SessionModel session;
  final VoidCallback? onOnlinePay;
  final VoidCallback? onHandCash;

  static const Color brandNavy = Color(0xFF1A3D63);

  const PrePaymentReceiptScreen({
    super.key,
    required this.session,
    this.onOnlinePay,
    this.onHandCash,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: brandNavy,
        elevation: 0,
        centerTitle: true,
        leading: GestureDetector(
          onTap: () => Navigator.of(context).maybePop(),
          child: Center(
            child: Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white, width: 1.5),
              ),
              alignment: Alignment.center,
              child: const Icon(
                Icons.arrow_back_rounded,
                color: Colors.white,
                size: 18,
              ),
            ),
          ),
        ),
        title: const Text(
          'Receipt',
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
              // 1. Paper Thermal Receipt Slip
              _buildPaperReceiptSlip(context),

              const SizedBox(height: 24),

              // 2. Online Pay Button (Solid Navy)
              GestureDetector(
                onTap: () {
                  if (onOnlinePay != null) {
                    onOnlinePay!();
                  } else {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => PaymentMethodScreen(session: session),
                      ),
                    );
                  }
                },
                child: Container(
                  height: 48,
                  decoration: BoxDecoration(
                    color: brandNavy,
                    borderRadius: BorderRadius.circular(10),
                    boxShadow: [
                      BoxShadow(
                        color: brandNavy.withValues(alpha: 0.25),
                        blurRadius: 6,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  alignment: Alignment.center,
                  child: const Text(
                    'Online Pay',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),

              const SizedBox(height: 12),

              // 3. Hand Cash Button (Solid Navy)
              GestureDetector(
                onTap: () {
                  if (onHandCash != null) {
                    onHandCash!();
                  } else {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => EndingGreetingScreen(
                          session: session,
                          paymentMethod: 'Hand Cash',
                        ),
                      ),
                    );
                  }
                },
                child: Container(
                  height: 48,
                  decoration: BoxDecoration(
                    color: brandNavy,
                    borderRadius: BorderRadius.circular(10),
                    boxShadow: [
                      BoxShadow(
                        color: brandNavy.withValues(alpha: 0.25),
                        blurRadius: 6,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  alignment: Alignment.center,
                  child: const Text(
                    'Hand Cash',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                    ),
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

  /// Exact Paper Thermal Slip matching Image 1 Panel 1
  Widget _buildPaperReceiptSlip(BuildContext context) {
    final now = session.updatedAt ?? session.createdAt ?? DateTime.now();
    final dateStr = DateFormat('MMM dd, yyyy').format(now);
    final cleanId = session.sessionId.replaceAll(RegExp(r'^SE-|-AU$'), '');
    final receiptNum = cleanId.isNotEmpty ? '$cleanId-SE' : '233689-SE';

    final total = session.totalAmount > 0
        ? session.totalAmount
        : (session.items.isNotEmpty
            ? session.items.fold(0.0, (acc, it) => acc + it.totalPrice)
            : 2500.0);

    return Container(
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
          // Top double line & Happy Mart
          _buildDashedLine(),
          const SizedBox(height: 6),
          const Center(
            child: Text(
              'HAPPY MART',
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.bold,
                letterSpacing: 1.5,
                color: Colors.black87,
              ),
            ),
          ),
          const SizedBox(height: 6),
          _buildDashedLine(),

          const SizedBox(height: 18),

          // Receipt No & Date
          Text(
            'Receipt No: $receiptNum',
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Colors.black87,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'Date: $dateStr',
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Colors.black87,
            ),
          ),

          const SizedBox(height: 18),
          _buildDashedLine(),
          const SizedBox(height: 8),

          // Table Header: Product Qty Price
          const Row(
            children: [
              Expanded(
                flex: 5,
                child: Text(
                  'Product',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
              ),
              Expanded(
                flex: 2,
                child: Text(
                  'Qty',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
              ),
              Expanded(
                flex: 3,
                child: Text(
                  'Price',
                  textAlign: TextAlign.right,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 8),
          _buildDashedLine(),
          const SizedBox(height: 10),

          // Table Items
          if (session.items.isNotEmpty)
            ...session.items.map((it) => _buildReceiptRow(
                  it.name,
                  it.quantity.toString().padLeft(2, '0'),
                  'Rs.${it.totalPrice.toStringAsFixed(0)}',
                ))
          else ...[
            _buildReceiptRow('Face Wash - Ponds', '02', 'Rs. 600'),
            _buildReceiptRow('Shampoo - Dove', '01', 'Rs. 450'),
            _buildReceiptRow('Toothpaste - Colgate', '02', 'Rs. 340'),
            _buildReceiptRow('Oil - Dalda', '01', 'Rs. 250'),
            _buildReceiptRow('Kitchen - Kit', '01', 'Rs. 500'),
            _buildReceiptRow('Hair Gel - Aloevera', '01', 'Rs. 600'),
          ],

          const SizedBox(height: 10),
          _buildDashedLine(),
          const SizedBox(height: 14),

          // Total Amount
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Total Amount:',
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              Text(
                'Rs.${total.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
            ],
          ),

          const SizedBox(height: 14),
          _buildDashedLine(),
          const SizedBox(height: 20),

          // Thank You Footer
          const Center(
            child: Text(
              'Thank You For Shopping!',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: Colors.black87,
              ),
            ),
          ),
          const SizedBox(height: 4),
          const Center(
            child: Text(
              'Visit Again',
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w500,
                color: Colors.black54,
              ),
            ),
          ),
          const SizedBox(height: 10),
        ],
      ),
    );
  }

  Widget _buildReceiptRow(String product, String qty, String price) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4.0),
      child: Row(
        children: [
          Expanded(
            flex: 5,
            child: Text(
              product,
              style: const TextStyle(fontSize: 11.5, color: Colors.black87),
              overflow: TextOverflow.ellipsis,
            ),
          ),
          Expanded(
            flex: 2,
            child: Text(
              qty,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 11.5, color: Colors.black87),
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              price,
              textAlign: TextAlign.right,
              style: const TextStyle(fontSize: 11.5, color: Colors.black87),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDashedLine() {
    return LayoutBuilder(
      builder: (context, constraints) {
        final count = (constraints.maxWidth / 6).floor();
        return Text(
          '-' * count,
          maxLines: 1,
          style: const TextStyle(
            color: Colors.black38,
            fontSize: 10,
            letterSpacing: 1.5,
          ),
        );
      },
    );
  }
}
