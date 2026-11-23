import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/status_badge.dart';
import '../../../payment/presentation/screens/payment_method_screen.dart';
import '../../../payment/presentation/screens/cash_checkout_screen.dart';
import '../../data/models/session_model.dart';

/// Screen CUST-15: Pre-Payment Thermal Bill Slip View
/// Reference: UI/customer/Receipt.png, Receipt-1.png, Receipt-2.png & FRONTEND_SPEC.md
///
/// Features:
/// - Styled digital thermal slip showing "HAPPY MART" store details, NTN/STRN, POS info.
/// - Full itemized product table (ITEM, QTY x PRICE, TOTAL) with 18% FBR GST calculation.
/// - Prominent total amount display in PKR.
/// - Dual Payment Pathway CTAs:
///   1. [Online Pay] -> Routes to Payment Method chooser (SG-030).
///   2. [Hand Cash] -> Routes to Cash Counter OTP workflow (SG-033/SG-034).
class PrePaymentReceiptScreen extends StatelessWidget {
  final SessionModel session;
  final VoidCallback? onOnlinePay;
  final VoidCallback? onHandCash;

  const PrePaymentReceiptScreen({
    super.key,
    required this.session,
    this.onOnlinePay,
    this.onHandCash,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.cardWhite,
        elevation: 0.5,
        centerTitle: true,
        leading: IconButton(
          key: const Key('pre_payment_back_button'),
          icon: const Icon(Icons.arrow_back_ios_new_rounded, color: AppColors.primaryNavy, size: 20),
          tooltip: 'Back to Cart',
          onPressed: () => Navigator.of(context).maybePop(),
        ),
        title: const Column(
          children: [
            Text(
              'Bill Slip',
              style: TextStyle(
                color: AppColors.primaryNavy,
                fontSize: 18.0,
                fontWeight: FontWeight.bold,
              ),
            ),
            Text(
              'Pre-Payment Review',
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
            child: Center(
              child: StatusBadge(
                type: BadgeType.pending,
                customText: 'UNPAID',
              ),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(
          horizontal: AppDimensions.paddingLarge,
          vertical: AppDimensions.paddingMedium,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Thermal Paper Bill Card
            _buildThermalSlipCard(context),

            const SizedBox(height: AppDimensions.space20),

            // Payment Pathway Selection Section
            _buildPaymentPathwaySection(context),

            const SizedBox(height: AppDimensions.space24),
          ],
        ),
      ),
    );
  }

  /// Thermal Paper Bill Container
  Widget _buildThermalSlipCard(BuildContext context) {
    final now = session.updatedAt ?? session.createdAt ?? DateTime.now();
    final dateStr = _formatTimestamp(now);

    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight, width: 1.2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(AppDimensions.paddingLarge),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Store Branding Header
            _buildStoreHeader(),

            const DashedDivider(),

            // Session & Receipt Metadata
            _buildMetaRow('Receipt / Session ID:', session.sessionId, isBold: true),
            const SizedBox(height: 4),
            _buildMetaRow('Date & Time:', dateStr),
            const SizedBox(height: 4),
            _buildMetaRow('Terminal:', 'POS-ISB-001 (Self-Checkout)'),
            const SizedBox(height: 4),
            _buildMetaRow('Customer:', session.customerName),
            const SizedBox(height: 4),
            _buildMetaRow('Status:', 'UNPAID (Pending Payment)'),

            const DashedDivider(),

            // Itemized Table Header
            const Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  flex: 5,
                  child: Text(
                    'ITEM',
                    style: TextStyle(
                      fontSize: 11.0,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textMuted,
                      letterSpacing: 0.8,
                    ),
                  ),
                ),
                Expanded(
                  flex: 3,
                  child: Text(
                    'QTY x PRICE',
                    style: TextStyle(
                      fontSize: 11.0,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textMuted,
                      letterSpacing: 0.8,
                    ),
                    textAlign: TextAlign.center,
                  ),
                ),
                Expanded(
                  flex: 3,
                  child: Text(
                    'TOTAL',
                    style: TextStyle(
                      fontSize: 11.0,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textMuted,
                      letterSpacing: 0.8,
                    ),
                    textAlign: TextAlign.right,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),

            // Itemized Rows
            if (session.items.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 12.0),
                child: Center(
                  child: Text(
                    'No items in cart',
                    style: TextStyle(color: AppColors.textMuted, fontStyle: FontStyle.italic),
                  ),
                ),
              )
            else
              ...session.items.map(_buildItemRow),

            const DashedDivider(),

            // Totals Breakdown
            _buildMathRow('Items Count', '${session.itemCount} items'),
            const SizedBox(height: 4),
            _buildMathRow('Subtotal (Excl. Tax)', 'PKR ${session.subtotal.toStringAsFixed(0)}'),
            const SizedBox(height: 4),
            _buildMathRow('FBR GST (18%)', 'PKR ${session.taxAmount.toStringAsFixed(0)}'),
            const Divider(height: 18.0, thickness: 1.0, color: AppColors.borderLight),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Total Payable',
                  style: TextStyle(
                    fontSize: 16.0,
                    fontWeight: FontWeight.bold,
                    color: AppColors.primaryNavy,
                  ),
                ),
                Text(
                  'PKR ${session.totalAmount.toStringAsFixed(0)}',
                  key: const Key('receipt_grand_total'),
                  style: const TextStyle(
                    fontSize: 20.0,
                    fontWeight: FontWeight.w800,
                    color: AppColors.primaryNavy,
                  ),
                ),
              ],
            ),

            const DashedDivider(),

            // Thermal Slip Footer & Barcode Simulation
            _ThermalBarcodeWidget(code: session.sessionId),
            const SizedBox(height: 10),
            const Text(
              'FBR Digitally Integrated Sales Invoice',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: 2),
            const Text(
              'Thank you for shopping at Happy Mart!',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 10.5,
                color: AppColors.textMuted,
                fontStyle: FontStyle.italic,
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Store Branding Header
  Widget _buildStoreHeader() {
    return Column(
      children: [
        Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(
            color: AppColors.primaryNavy.withValues(alpha: 0.1),
            shape: BoxShape.circle,
          ),
          child: const Icon(
            Icons.shopping_bag_outlined,
            color: AppColors.primaryNavy,
            size: 24,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'HAPPY MART',
          style: TextStyle(
            fontSize: 18.0,
            fontWeight: FontWeight.w900,
            color: AppColors.primaryNavy,
            letterSpacing: 1.5,
          ),
        ),
        const Text(
          'Sector F-7 Markaz, Islamabad',
          style: TextStyle(
            fontSize: 12.0,
            color: AppColors.textSecondary,
            fontWeight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: 2),
        const Text(
          'Tel: +92 51 111 222 333',
          style: TextStyle(
            fontSize: 11.0,
            color: AppColors.textMuted,
          ),
        ),
        const SizedBox(height: 2),
        const Text(
          'STRN: 3277876123456 | NTN: 8934521-7',
          style: TextStyle(
            fontSize: 10.5,
            color: AppColors.textMuted,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }

  /// Single line item row in bill table
  Widget _buildItemRow(SessionItemModel item) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4.5),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            flex: 5,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.name,
                  style: const TextStyle(
                    fontSize: 13.0,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                Text(
                  item.barcode,
                  style: const TextStyle(
                    fontSize: 10.0,
                    color: AppColors.textMuted,
                    fontFamily: 'monospace',
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              '${item.quantity} x ${item.unitPrice.toStringAsFixed(0)}',
              style: const TextStyle(
                fontSize: 12.0,
                color: AppColors.textSecondary,
              ),
              textAlign: TextAlign.center,
            ),
          ),
          Expanded(
            flex: 3,
            child: Text(
              'PKR ${item.totalPrice.toStringAsFixed(0)}',
              style: const TextStyle(
                fontSize: 13.0,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
              textAlign: TextAlign.right,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetaRow(String label, String value, {bool isBold = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 11.5,
            color: AppColors.textSecondary,
          ),
        ),
        Flexible(
          child: Text(
            value,
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: isBold ? FontWeight.bold : FontWeight.w600,
              color: isBold ? AppColors.primaryNavy : AppColors.textPrimary,
            ),
            textAlign: TextAlign.right,
          ),
        ),
      ],
    );
  }

  Widget _buildMathRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 12.5,
            color: AppColors.textSecondary,
          ),
        ),
        Text(
          value,
          style: const TextStyle(
            fontSize: 13.0,
            fontWeight: FontWeight.w600,
            color: AppColors.textPrimary,
          ),
        ),
      ],
    );
  }

  /// Payment Pathway Section with Dual CTAs: [Online Pay] and [Hand Cash]
  Widget _buildPaymentPathwaySection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'Choose Payment Pathway',
          style: TextStyle(
            fontSize: 15.0,
            fontWeight: FontWeight.bold,
            color: AppColors.primaryNavy,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Select your preferred payment channel to complete checkout and generate exit pass.',
          style: TextStyle(
            fontSize: 12.5,
            color: AppColors.textSecondary,
          ),
        ),
        const SizedBox(height: AppDimensions.space16),

        // 1. Primary Action: Online Pay
        PrimaryButton(
          key: const Key('online_pay_button'),
          label: 'Online Pay (Wallet / Card)',
          icon: const Icon(Icons.payment_rounded, color: AppColors.textWhite, size: 20),
          onPressed: () {
            if (onOnlinePay != null) {
              onOnlinePay!();
            } else {
              _handleDefaultOnlinePay(context);
            }
          },
        ),

        const SizedBox(height: AppDimensions.space12),

        // 2. Secondary Action: Hand Cash
        OutlinedButton.icon(
          key: const Key('hand_cash_button'),
          style: OutlinedButton.styleFrom(
            foregroundColor: AppColors.primaryNavy,
            side: const BorderSide(color: AppColors.primaryNavy, width: 1.5),
            padding: const EdgeInsets.symmetric(vertical: 14.0),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            ),
          ),
          icon: const Icon(Icons.point_of_sale_rounded, color: AppColors.primaryNavy, size: 20),
          label: const Text(
            'Hand Cash (Pay at Cash Counter)',
            style: TextStyle(
              fontSize: 15.0,
              fontWeight: FontWeight.bold,
              color: AppColors.primaryNavy,
            ),
          ),
          onPressed: () {
            if (onHandCash != null) {
              onHandCash!();
            } else {
              _handleDefaultHandCash(context);
            }
          },
        ),
      ],
    );
  }

  void _handleDefaultOnlinePay(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => PaymentMethodScreen(session: session),
      ),
    );
  }

  void _handleDefaultHandCash(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        ),
        title: const Row(
          children: [
            Icon(Icons.point_of_sale_rounded, color: AppColors.primaryNavy, size: 26),
            SizedBox(width: 8),
            Text('Cash Payment Request'),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Session ID: ${session.sessionId}',
              style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.primaryNavy),
            ),
            const SizedBox(height: 8),
            Text(
              'Total Amount Due: PKR ${session.totalAmount.toStringAsFixed(0)}',
              style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15.0),
            ),
            const SizedBox(height: 12),
            const Text(
              'Please proceed to any cashier workstation. Present your Session ID or generated Cash OTP to pay in cash and obtain your gate exit pass.',
              style: TextStyle(fontSize: 13.0, color: AppColors.textSecondary),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Understood', style: TextStyle(color: AppColors.primaryNavy)),
          ),
          ElevatedButton(
            key: const Key('proceed_to_cash_otp_button'),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primaryNavy,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
              ),
            ),
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => CashCheckoutScreen(session: session),
                ),
              );
            },
            child: const Text('Proceed to Cash OTP', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  String _formatTimestamp(DateTime dt) {
    final months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    final month = months[dt.month - 1];
    final hour = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
    final period = dt.hour >= 12 ? 'PM' : 'AM';
    final minute = dt.minute.toString().padLeft(2, '0');
    return '${dt.day} $month ${dt.year}, $hour:$minute $period';
  }
}

/// Dashed divider mimicking thermal paper cut or section line
class DashedDivider extends StatelessWidget {
  final double height;
  final Color color;
  final double dashWidth;
  final double dashSpace;

  const DashedDivider({
    super.key,
    this.height = 1.0,
    this.color = AppColors.border,
    this.dashWidth = 5.0,
    this.dashSpace = 3.0,
  });

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final boxWidth = constraints.constrainWidth();
        final dashCount = (boxWidth / (dashWidth + dashSpace)).floor();
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 10.0),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: List.generate(dashCount, (_) {
              return SizedBox(
                width: dashWidth,
                height: height,
                child: DecoratedBox(
                  decoration: BoxDecoration(color: color),
                ),
              );
            }),
          ),
        );
      },
    );
  }
}

/// Barcode stripe pattern simulation for thermal receipt footer
class _ThermalBarcodeWidget extends StatelessWidget {
  final String code;

  const _ThermalBarcodeWidget({required this.code});

  @override
  Widget build(BuildContext context) {
    final pattern = [2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 1, 2, 3, 2, 1, 4, 2, 1, 3, 1, 2, 1, 3, 2, 1, 2, 3, 1, 2, 4, 1, 2];
    return Column(
      children: [
        SizedBox(
          height: 36,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: pattern.map((w) {
              return Container(
                width: w.toDouble(),
                margin: const EdgeInsets.symmetric(horizontal: 1.2),
                color: Colors.black87,
              );
            }).toList(),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          code,
          style: const TextStyle(
            fontFamily: 'monospace',
            fontSize: 11,
            letterSpacing: 2.0,
            fontWeight: FontWeight.w600,
            color: AppColors.textSecondary,
          ),
        ),
      ],
    );
  }
}
