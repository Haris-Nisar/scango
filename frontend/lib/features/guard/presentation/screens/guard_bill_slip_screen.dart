import 'package:flutter/material.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../data/repositories/guard_repository.dart';

/// Screen GUARD-03: Verified PAID Exit Slip (Green State)
/// Mockup Reference: reference/UI/gate_guard/Bill Slip.png
/// Specification: docs/FRONTEND_SPEC.md Screen GUARD-03 & docs/FEATURE_TICKETS.md SG-042
class GuardBillSlipScreen extends StatefulWidget {
  final Map<String, dynamic> verificationData;
  final GuardRepository? repository;
  final VoidCallback? onPrint;
  final void Function(Map<String, dynamic> result)? onApproved;
  final VoidCallback? onClose;

  const GuardBillSlipScreen({
    super.key,
    required this.verificationData,
    this.repository,
    this.onPrint,
    this.onApproved,
    this.onClose,
  });

  @override
  State<GuardBillSlipScreen> createState() => _GuardBillSlipScreenState();
}

class _GuardBillSlipScreenState extends State<GuardBillSlipScreen> {
  late final GuardRepository _repository;
  bool _isClearing = false;
  String? _clearError;
  bool _isExitCleared = false;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? DefaultGuardRepository();
  }

  String get _sessionId {
    return widget.verificationData['session_id'] as String? ??
        widget.verificationData['sessionId'] as String? ??
        'SE-233689-AU';
  }

  String get _receiptNo {
    return widget.verificationData['receipt_no'] as String? ??
        widget.verificationData['receiptNo'] as String? ??
        '233689-SE';
  }

  double get _totalAmount {
    final amt = widget.verificationData['total_amount'] ??
        widget.verificationData['paidAmount'] ??
        5450.0;
    if (amt is num) return amt.toDouble();
    return double.tryParse(amt.toString()) ?? 5450.0;
  }

  String get _paymentMethodText {
    final method = widget.verificationData['payment_method'] as String? ??
        widget.verificationData['paymentMethod'] as String? ??
        'Wallet';
    final upper = method.toUpperCase();
    if (upper.contains('CASH')) return 'Paid via Cash';
    if (upper.contains('JAZZ')) return 'Paid via JazzCash';
    if (upper.contains('EASY')) return 'Paid via EasyPaisa';
    return 'Paid via $method';
  }

  String get _formattedTime {
    final raw = widget.verificationData['issued_at'] as String? ??
        widget.verificationData['timestamp'] as String?;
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
    final rawItems = widget.verificationData['items'] as List?;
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

    // Default itemized list matching reference/UI/gate_guard/Bill Slip.png
    return const [
      {'name': 'Face Wash - Ponds', 'qty': 2, 'price': 600.0},
      {'name': 'Shampoo - Dove', 'qty': 1, 'price': 450.0},
      {'name': 'Toothpaste - Colgate', 'qty': 2, 'price': 340.0},
      {'name': 'Oil - Dalda', 'qty': 1, 'price': 3250.0},
      {'name': 'Kitchen-Kit', 'qty': 1, 'price': 500.0},
      {'name': 'Hair Gel - Aloevera', 'qty': 1, 'price': 600.0},
    ];
  }

  Future<void> _handleApproveExit() async {
    if (_isClearing || _isExitCleared) return;

    setState(() {
      _isClearing = true;
      _clearError = null;
    });

    try {
      final res = await _repository.clearExit(_sessionId);
      setState(() {
        _isClearing = false;
        _isExitCleared = true;
      });

      if (widget.onApproved != null) {
        widget.onApproved!(res);
      } else {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.successGreen,
            content: Row(
              children: [
                Icon(Icons.check_circle, color: Colors.white),
                SizedBox(width: 8),
                Text('Exit Turnstile Cleared Successfully!'),
              ],
            ),
          ),
        );
      }
    } catch (e) {
      setState(() {
        _isClearing = false;
        _clearError = e.toString().replaceAll('Exception: ', '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Column(
          children: [
            // Top App Bar matching reference/UI/gate_guard/Bill Slip.png
            _buildTopAppBar(),

            if (_clearError != null)
              Container(
                key: const Key('guard_bill_error_banner'),
                color: AppColors.alertRed.withValues(alpha: 0.12),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Row(
                  children: [
                    const Icon(Icons.error_outline, color: AppColors.alertRed, size: 20),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _clearError!,
                        style: const TextStyle(
                          color: AppColors.alertRed,
                          fontWeight: FontWeight.w600,
                          fontSize: 13,
                        ),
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
                    // Centered Thermal Bill Slip Container
                    _buildThermalBillSlip(),

                    const SizedBox(height: AppDimensions.space24),

                    // Status Card
                    _buildFieldGroup(
                      label: 'Status:',
                      content: _paymentMethodText,
                      key: const Key('guard_slip_status_field'),
                    ),

                    const SizedBox(height: AppDimensions.space16),

                    // Amount Card
                    _buildFieldGroup(
                      label: 'Amount:',
                      content: 'Rs.${_totalAmount.toStringAsFixed(0)}',
                      key: const Key('guard_slip_amount_field'),
                    ),

                    const SizedBox(height: AppDimensions.space16),

                    // Time Card
                    _buildFieldGroup(
                      label: 'Time:',
                      content: _formattedTime,
                      key: const Key('guard_slip_time_field'),
                    ),

                    const SizedBox(height: AppDimensions.space24),

                    // Printer Action Button
                    InkWell(
                      key: const Key('guard_print_bill_button'),
                      onTap: () {
                        if (widget.onPrint != null) {
                          widget.onPrint!();
                        } else {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Simulated receipt print sent to thermal printer'),
                            ),
                          );
                        }
                      },
                      borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                      child: Container(
                        height: 52,
                        decoration: BoxDecoration(
                          color: AppColors.primaryNavy,
                          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primaryNavy.withValues(alpha: 0.25),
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

                    // Approve Exit Action Button
                    PrimaryButton(
                      key: const Key('guard_approve_exit_button'),
                      label: _isExitCleared ? 'Exit Cleared ✓' : 'Approve Exit',
                      icon: Icon(
                        _isExitCleared ? Icons.check_circle : Icons.check_circle_outline,
                        color: Colors.white,
                        size: 20,
                      ),
                      backgroundColor:
                          _isExitCleared ? AppColors.textSecondary : AppColors.successGreen,
                      isLoading: _isClearing,
                      onPressed: _isExitCleared ? null : _handleApproveExit,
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

  /// Top App Bar matching reference/UI/gate_guard/Bill Slip.png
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
                  key: const Key('guard_slip_back_button'),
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
                    key: const Key('guard_top_session_id'),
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

  /// Digital Thermal Bill Card Container
  Widget _buildThermalBillSlip() {
    return Center(
      child: Container(
        width: 320,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          border: Border.all(
            color: const Color(0xFF333333),
            width: 1.5,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.08),
              blurRadius: 10,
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
              key: const Key('guard_thermal_receipt_no'),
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
                  key: const Key('guard_thermal_total_amount'),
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

  /// Field group matching Status, Amount, Time boxes in reference/UI/gate_guard/Bill Slip.png
  Widget _buildFieldGroup({
    required String label,
    required String content,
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
              color: AppColors.primaryNavy,
              width: 2.0,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.04),
                blurRadius: 6,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Text(
            content,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: AppColors.primaryNavy,
            ),
          ),
        ),
      ],
    );
  }
}
