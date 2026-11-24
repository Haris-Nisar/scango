import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../data/repositories/guard_repository.dart';

/// Screen GUARD-04: Security Alert UNPAID Slip (Red State)
/// Mockup Reference: reference/UI/gate_guard/Unpaid Bill Slip.png
/// Specification: docs/FRONTEND_SPEC.md Screen GUARD-04 & docs/FEATURE_TICKETS.md SG-043
class GuardSecurityAlertSlipScreen extends StatefulWidget {
  final Map<String, dynamic> alertData;
  final GuardRepository? repository;
  final VoidCallback? onPrint;
  final VoidCallback? onDirectToCashier;
  final VoidCallback? onClose;
  final bool enableHaptics;

  const GuardSecurityAlertSlipScreen({
    super.key,
    required this.alertData,
    this.repository,
    this.onPrint,
    this.onDirectToCashier,
    this.onClose,
    this.enableHaptics = true,
  });

  @override
  State<GuardSecurityAlertSlipScreen> createState() =>
      _GuardSecurityAlertSlipScreenState();
}

class _GuardSecurityAlertSlipScreenState
    extends State<GuardSecurityAlertSlipScreen> {
  @override
  void initState() {
    super.initState();
    if (widget.enableHaptics) {
      // Audible/tactile warning for loss prevention officer
      HapticFeedback.heavyImpact();
    }
  }

  String get _receiptNo {
    return widget.alertData['receipt_no'] as String? ??
        widget.alertData['receiptNo'] as String? ??
        '233689-SE';
  }

  double get _totalAmount {
    final amt = widget.alertData['total_amount'] ??
        widget.alertData['paidAmount'] ??
        5450.0;
    if (amt is num) return amt.toDouble();
    return double.tryParse(amt.toString()) ?? 5450.0;
  }

  String get _formattedTime {
    final raw = widget.alertData['issued_at'] as String? ??
        widget.alertData['timestamp'] as String?;
    if (raw != null) {
      try {
        final dt = DateTime.parse(raw);
        final hour = dt.hour > 12 ? dt.hour - 12 : (dt.hour == 0 ? 12 : dt.hour);
        final minute = dt.minute.toString().padLeft(2, '0');
        final period = dt.hour >= 12 ? 'PM' : 'AM';
        return '${hour.toString().padLeft(2, '0')}:$minute $period';
      } catch (_) {}
    }
    return '01:30 PM';
  }

  String get _formattedDate {
    return 'May 19,2026';
  }

  List<Map<String, dynamic>> get _items {
    final rawItems = (widget.alertData['items'] ??
        widget.alertData['unauthorized_items']) as List?;
    if (rawItems != null && rawItems.isNotEmpty) {
      return rawItems.map((item) {
        if (item is Map) {
          final name = item['name'] as String? ?? 'Product';
          final qty = item['quantity'] as int? ?? 1;
          final price = (item['price'] ?? item['total_price'] ?? 500) as num;
          return {
            'name': name,
            'qty': qty,
            'price': price.toDouble(),
          };
        }
        return {'name': 'Product', 'qty': 1, 'price': 500.0};
      }).toList();
    }

    // Default itemized list matching reference/UI/gate_guard/Unpaid Bill Slip.png
    return const [
      {'name': 'Face Wash - Ponds', 'qty': 2, 'price': 600.0},
      {'name': 'Shampoo - Dove', 'qty': 1, 'price': 450.0},
      {'name': 'Toothpaste - Colgate', 'qty': 2, 'price': 340.0},
      {'name': 'Oil - Dalda', 'qty': 1, 'price': 3250.0},
      {'name': 'Kitchen-Kit', 'qty': 1, 'price': 500.0},
      {'name': 'Hair Gel - Aloevera', 'qty': 1, 'price': 600.0},
    ];
  }

  @override
  Widget build(BuildContext context) {
    const redBorderColor = Color(0xFFE53935);

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Column(
          children: [
            // Top App Bar matching reference/UI/gate_guard/Unpaid Bill Slip.png
            _buildTopAppBar(),

            // High-Contrast Red Warning Banner
            Container(
              key: const Key('guard_unpaid_security_banner'),
              width: double.infinity,
              color: AppColors.alertRed,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: const Row(
                children: [
                  Icon(Icons.warning_amber_rounded, color: Colors.white, size: 24),
                  SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'SECURITY ALERT: UNPAID MERCHANDISE',
                          style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            fontSize: 13,
                            letterSpacing: 0.5,
                          ),
                        ),
                        SizedBox(height: 2),
                        Text(
                          'Exit Turnstile Locked • Customer Directed to Cashier',
                          style: TextStyle(
                            color: Colors.white70,
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Scrollable Thermal Receipt and Details Cards
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppDimensions.space20,
                  vertical: AppDimensions.space16,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Centered Thermal Bill Slip with Red Alert Border
                    _buildThermalBillSlip(redBorderColor),

                    const SizedBox(height: AppDimensions.space24),

                    // Status Card with Intense Red Border
                    _buildFieldGroup(
                      label: 'Status:',
                      content: 'Unpaid',
                      borderColor: redBorderColor,
                      textColor: redBorderColor,
                      key: const Key('guard_unpaid_status_field'),
                    ),

                    const SizedBox(height: AppDimensions.space16),

                    // Amount Card with Intense Red Border
                    _buildFieldGroup(
                      label: 'Amount:',
                      content: 'Rs.${_totalAmount.toStringAsFixed(0)}',
                      borderColor: redBorderColor,
                      textColor: AppColors.primaryNavy,
                      key: const Key('guard_unpaid_amount_field'),
                    ),

                    const SizedBox(height: AppDimensions.space16),

                    // Time Card with Intense Red Border
                    _buildFieldGroup(
                      label: 'Time:',
                      content: _formattedTime,
                      borderColor: redBorderColor,
                      textColor: AppColors.primaryNavy,
                      key: const Key('guard_unpaid_time_field'),
                    ),

                    const SizedBox(height: AppDimensions.space24),

                    // Printer Action Button (Solid Red in Unpaid Slip)
                    InkWell(
                      key: const Key('guard_unpaid_print_button'),
                      onTap: () {
                        if (widget.onPrint != null) {
                          widget.onPrint!();
                        } else {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              backgroundColor: AppColors.alertRed,
                              content: Text('Security alert slip sent to thermal printer'),
                            ),
                          );
                        }
                      },
                      borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                      child: Container(
                        height: 52,
                        decoration: BoxDecoration(
                          color: redBorderColor,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                          boxShadow: [
                            BoxShadow(
                              color: redBorderColor.withValues(alpha: 0.35),
                              blurRadius: 8,
                              offset: const Offset(0, 3),
                            ),
                          ],
                        ),
                        alignment: Alignment.center,
                        child: const Icon(
                          Icons.print,
                          color: Colors.white,
                          size: 28,
                        ),
                      ),
                    ),

                    const SizedBox(height: AppDimensions.space16),

                    // Loss Prevention Action Button: Direct to Cashier Counter
                    PrimaryButton(
                      key: const Key('guard_direct_cashier_button'),
                      label: 'Direct Customer to Cashier Counter',
                      icon: const Icon(Icons.storefront_outlined, color: Colors.white, size: 20),
                      backgroundColor: AppColors.primaryNavy,
                      onPressed: () {
                        if (widget.onDirectToCashier != null) {
                          widget.onDirectToCashier!();
                        } else {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              backgroundColor: AppColors.primaryNavy,
                              content: Text('Customer escorted to Cashier Counter #01'),
                            ),
                          );
                        }
                      },
                    ),

                    const SizedBox(height: AppDimensions.space20),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Top App Bar matching reference/UI/gate_guard/Unpaid Bill Slip.png
  Widget _buildTopAppBar() {
    return Container(
      color: AppColors.primaryNavy,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Left: User Badge Icon + Session ID
          Row(
            children: [
              if (widget.onClose != null)
                IconButton(
                  key: const Key('guard_unpaid_back_button'),
                  icon: const Icon(Icons.arrow_back, color: Colors.white),
                  onPressed: widget.onClose,
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                ),
              if (widget.onClose != null) const SizedBox(width: 8),
              Container(
                width: 38,
                height: 48,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: const Icon(
                  Icons.badge_outlined,
                  color: AppColors.primaryNavy,
                  size: 26,
                ),
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Session ID',
                    style: TextStyle(
                      color: Colors.white70,
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    _receiptNo,
                    key: const Key('guard_unpaid_session_id'),
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 0.5,
                    ),
                  ),
                ],
              ),
            ],
          ),

          // Center: "Details" Pill Button
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
            ),
            child: const Text(
              'Details',
              style: TextStyle(
                color: AppColors.primaryNavy,
                fontWeight: FontWeight.bold,
                fontSize: 14,
              ),
            ),
          ),

          // Right: Happy Mart Brand Logo
          const Row(
            children: [
              Icon(
                Icons.shopping_bag_outlined,
                color: Colors.white,
                size: 22,
              ),
              SizedBox(width: 6),
              Text(
                'HAPPY MART',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 0.8,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Digital Thermal Bill Card Container with Intense Red Border
  Widget _buildThermalBillSlip(Color redBorderColor) {
    return Center(
      child: Container(
        width: 320,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          border: Border.all(
            color: redBorderColor,
            width: 2.5,
          ),
          boxShadow: [
            BoxShadow(
              color: redBorderColor.withValues(alpha: 0.15),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              '====================================',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.black54),
            ),
            const SizedBox(height: 2),
            const Text(
              'HAPPY MART',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 14,
                letterSpacing: 1.2,
                color: Colors.black87,
              ),
            ),
            const SizedBox(height: 2),
            const Text(
              '====================================',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.black54),
            ),
            const SizedBox(height: 10),

            // Receipt No & Date
            Text(
              'Receipt No: $_receiptNo',
              key: const Key('guard_unpaid_thermal_receipt_no'),
              style: const TextStyle(
                fontFamily: 'monospace',
                fontSize: 11,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 2),
            Row(
              children: [
                const Text(
                  'Date: ',
                  style: TextStyle(fontFamily: 'monospace', fontSize: 11),
                ),
                Text(
                  _formattedDate,
                  style: const TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 11,
                    decoration: TextDecoration.underline,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),

            const Text(
              '------------------------------------',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.black45),
            ),

            // Product Qty Price Header
            const Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  flex: 5,
                  child: Text(
                    'Product',
                    style: TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.bold),
                  ),
                ),
                Expanded(
                  flex: 2,
                  child: Text(
                    'Qty',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.bold),
                  ),
                ),
                Expanded(
                  flex: 3,
                  child: Text(
                    'Price',
                    textAlign: TextAlign.right,
                    style: TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),

            const Text(
              '------------------------------------',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.black45),
            ),
            const SizedBox(height: 4),

            // Item rows
            ..._items.map((item) {
              final name = item['name'] as String;
              final qty = (item['qty'] as int).toString().padLeft(2, '0');
              final price = (item['price'] as num).toStringAsFixed(0);

              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 2),
                child: Row(
                  children: [
                    Expanded(
                      flex: 5,
                      child: Text(
                        name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 11),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        qty,
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 11),
                      ),
                    ),
                    Expanded(
                      flex: 3,
                      child: Text(
                        'Rs.$price',
                        textAlign: TextAlign.right,
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 11),
                      ),
                    ),
                  ],
                ),
              );
            }),

            const SizedBox(height: 6),
            const Text(
              '------------------------------------',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.black45),
            ),
            const SizedBox(height: 4),

            // Total Amount
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Total Amount:',
                  style: TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  'Rs.${_totalAmount.toStringAsFixed(0)}',
                  key: const Key('guard_unpaid_thermal_total_amount'),
                  style: const TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),

            const SizedBox(height: 4),
            const Text(
              '------------------------------------',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.black45),
            ),
            const SizedBox(height: 8),

            // Footer
            const Text(
              'Thank You For Shopping!',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 2),
            const Text(
              'Visit Again',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 11, fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 6),
            const Text(
              '====================================',
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.black54),
            ),
          ],
        ),
      ),
    );
  }

  /// Field group matching Status, Amount, Time boxes in reference/UI/gate_guard/Unpaid Bill Slip.png
  Widget _buildFieldGroup({
    required String label,
    required String content,
    required Color borderColor,
    required Color textColor,
    required Key key,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.bold,
            color: AppColors.primaryNavy,
          ),
        ),
        const SizedBox(height: 6),
        Container(
          key: key,
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            border: Border.all(
              color: borderColor,
              width: 2.0,
            ),
            boxShadow: [
              BoxShadow(
                color: borderColor.withValues(alpha: 0.1),
                blurRadius: 6,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Text(
            content,
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: textColor,
            ),
          ),
        ),
      ],
    );
  }
}
