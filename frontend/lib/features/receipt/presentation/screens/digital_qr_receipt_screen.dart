import 'dart:async';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../../core/widgets/status_badge.dart';
import '../../../session/data/models/session_model.dart';
import '../../../session/data/repositories/session_repository.dart';
import '../../../session/presentation/bloc/session_bloc.dart';
import '../../../session/presentation/bloc/session_event.dart';
import '../../data/models/qr_receipt_model.dart';
import '../../data/repositories/receipt_repository.dart';
import 'ending_greeting_screen.dart';

/// Digital QR Receipt View (Screen CUST-18)
/// High-density vector QR code display with receipt summary and exit turnstile instructions
/// Reference: docs/FRONTEND_SPEC.md Screen CUST-18 & docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & 19
class DigitalQrReceiptScreen extends StatefulWidget {
  final String sessionId;
  final SessionModel? session;
  final QrReceiptModel? initialReceipt;
  final ReceiptRepository? repository;
  final SessionRepository? sessionRepository;
  final VoidCallback? onDone;
  final VoidCallback? onViewThermalSlip;

  const DigitalQrReceiptScreen({
    super.key,
    required this.sessionId,
    this.session,
    this.initialReceipt,
    this.repository,
    this.sessionRepository,
    this.onDone,
    this.onViewThermalSlip,
  });

  @override
  State<DigitalQrReceiptScreen> createState() => _DigitalQrReceiptScreenState();
}

class _DigitalQrReceiptScreenState extends State<DigitalQrReceiptScreen> {
  late final ReceiptRepository _repository;
  StreamSubscription<SessionModel>? _exitSub;
  QrReceiptModel? _receipt;
  bool _isLoading = false;
  String? _errorMessage;
  bool _isItemizedExpanded = false;
  bool _exitNavigated = false;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? DefaultReceiptRepository();
    if (widget.initialReceipt != null) {
      _receipt = widget.initialReceipt;
    } else {
      _fetchReceipt();
    }
    _listenForExitClearance();
  }

  SessionModel _resolvedSession(QrReceiptModel receipt) {
    return widget.session ??
        SessionModel(
          sessionId: widget.sessionId,
          customerUid: '',
          customerName: 'Customer',
          status: 'EXIT_CLEARED',
          subtotal: receipt.subtotal,
          taxAmount: receipt.taxAmount,
          totalAmount: receipt.totalAmount,
        );
  }

  void _goToThankYouScreen(SessionModel session) {
    if (!mounted || _exitNavigated) return;
    _exitNavigated = true;
    try {
      context.read<SessionBloc>().add(const SessionCheckActiveRequested());
    } catch (_) {}
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => EndingGreetingScreen(
          session: session,
          initialStage: GreetingStage.thankYouValuableTime,
        ),
      ),
    );
  }

  void _listenForExitClearance() {
    try {
      final sessionRepo = widget.sessionRepository ?? DefaultSessionRepository();
      _exitSub = sessionRepo.streamSession(widget.sessionId).listen(
        (session) {
          final isCleared = session.status == 'EXIT_CLEARED' ||
              session.receipt?['is_redeemed'] == true;
          if (!mounted || _exitNavigated || !isCleared) return;
          _goToThankYouScreen(session);
        },
        onError: (_) {},
      );
    } catch (_) {}
  }

  @override
  void dispose() {
    _exitSub?.cancel();
    super.dispose();
  }

  Future<void> _fetchReceipt() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final receipt = await _repository.getReceipt(widget.sessionId);
      if (mounted) {
        setState(() {
          _receipt = receipt;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _errorMessage = 'Unable to load digital QR receipt: $e';
          _isLoading = false;
        });
      }
    }
  }

  String _formatCurrency(double amount) {
    if (amount % 1 == 0) {
      return NumberFormat('#,##0').format(amount);
    }
    return NumberFormat('#,##0.00').format(amount);
  }

  String _formatDateTime(DateTime? dateTime) {
    if (dateTime == null) return 'Today';
    return DateFormat('dd MMM yyyy, hh:mm a').format(dateTime);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.primaryNavy,
        elevation: 0,
        centerTitle: true,
        leading: CircularBackButton(
          onPressed: () => Navigator.of(context).maybePop(),
        ),
        iconTheme: const IconThemeData(color: AppColors.textWhite),
        title: const Text(
          'Exit Gate Receipt',
          style: TextStyle(
            color: AppColors.textWhite,
            fontWeight: FontWeight.bold,
            fontSize: 18,
          ),
        ),
        actions: [
          IconButton(
            key: const Key('refresh_receipt_button'),
            icon: const Icon(Icons.refresh_rounded, color: AppColors.textWhite),
            tooltip: 'Refresh Receipt',
            onPressed: _fetchReceipt,
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading && _receipt == null) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(
              valueColor: AlwaysStoppedAnimation<Color>(AppColors.primaryNavy),
            ),
            SizedBox(height: AppDimensions.space16),
            Text(
              'Retrieving signed exit receipt...',
              style: TextStyle(
                color: AppColors.textSecondary,
                fontSize: 15,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      );
    }

    if (_errorMessage != null && _receipt == null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(AppDimensions.space24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(
                Icons.error_outline_rounded,
                size: 56,
                color: AppColors.alertRed,
              ),
              const SizedBox(height: AppDimensions.space16),
              Text(
                _errorMessage!,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: AppColors.textPrimary,
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: AppDimensions.space24),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.primaryNavy,
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppDimensions.space24,
                    vertical: AppDimensions.space12,
                  ),
                ),
                onPressed: _fetchReceipt,
                icon: const Icon(Icons.refresh_rounded, color: AppColors.textWhite),
                label: const Text(
                  'Retry',
                  style: TextStyle(color: AppColors.textWhite, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
        ),
      );
    }

    final receipt = _receipt!;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(AppDimensions.space16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // 1. Store Header & Status Card
          _buildStoreHeaderCard(receipt),

          const SizedBox(height: AppDimensions.space16),

          // 2. High-Density Vector QR Code Card (qr_flutter)
          _buildQrCodeCard(receipt),

          const SizedBox(height: AppDimensions.space16),

          // 3. Receipt Details & Payment Summary Card
          _buildReceiptDetailsCard(receipt),

          const SizedBox(height: AppDimensions.space16),

          // 4. Gate Guard Exit Turnstile Instructions Card
          _buildExitInstructionsCard(),

          const SizedBox(height: AppDimensions.space16),

          // 5. Itemized Breakdown Accordion
          if (receipt.items.isNotEmpty) _buildItemizedSection(receipt),

          const SizedBox(height: AppDimensions.space24),

          // 6. Action Buttons
          _buildActionButtons(receipt),

          const SizedBox(height: AppDimensions.space24),
        ],
      ),
    );
  }

  /// Store Branding & Official Paid Status Header Card
  Widget _buildStoreHeaderCard(QrReceiptModel receipt) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Container(
            padding: const EdgeInsets.all(AppDimensions.space12),
            decoration: BoxDecoration(
              color: AppColors.primaryNavy.withValues(alpha: 0.1),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.storefront_rounded,
              color: AppColors.primaryNavy,
              size: 28,
            ),
          ),
          const SizedBox(width: AppDimensions.space12),
          const Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'HAPPY MART',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w900,
                    color: AppColors.primaryNavy,
                    letterSpacing: 1.1,
                  ),
                ),
                SizedBox(height: 2),
                Text(
                  'Sector F-7 Markaz, Islamabad',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
                Text(
                  'POS Terminal #ISB-04 • FBR POS-ID: 88412',
                  style: TextStyle(
                    fontSize: 10,
                    color: AppColors.textMuted,
                  ),
                ),
              ],
            ),
          ),
          const StatusBadge(
            key: Key('paid_status_badge'),
            type: BadgeType.paid,
            customText: 'PAID',
          ),
        ],
      ),
    );
  }

  /// Central Vector QR Code Card with qr_flutter engine
  Widget _buildQrCodeCard(QrReceiptModel receipt) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppDimensions.space20,
        vertical: AppDimensions.space24,
      ),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.primaryNavy.withValues(alpha: 0.15), width: 1.5),
        boxShadow: [
          BoxShadow(
            color: AppColors.primaryNavy.withValues(alpha: 0.08),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          // Security Header Banner
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.verified_user_rounded,
                size: 18,
                color: AppColors.successGreen,
              ),
              const SizedBox(width: 6),
              const Text(
                'OFFICIAL EXIT PASS',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: AppColors.primaryNavy,
                  letterSpacing: 1.0,
                ),
              ),
            ],
          ),

          const SizedBox(height: AppDimensions.space16),

          // Vector QR Code Display
          Container(
            padding: const EdgeInsets.all(AppDimensions.space12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
              border: Border.all(color: AppColors.borderLight, width: 1),
            ),
            child: QrImageView(
              key: const Key('qr_image_view'),
              data: receipt.rawQrPayload,
              version: QrVersions.auto,
              size: 240.0,
              errorCorrectionLevel: QrErrorCorrectLevel.L,
              backgroundColor: AppColors.cardWhite,
              eyeStyle: const QrEyeStyle(
                eyeShape: QrEyeShape.square,
                color: AppColors.primaryNavy,
              ),
              dataModuleStyle: const QrDataModuleStyle(
                dataModuleShape: QrDataModuleShape.square,
                color: AppColors.primaryNavy,
              ),
            ),
          ),

          const SizedBox(height: AppDimensions.space16),

          // Cryptographic Badge & Token Details
          Container(
            padding: const EdgeInsets.symmetric(
              horizontal: AppDimensions.space12,
              vertical: AppDimensions.space8,
            ),
            decoration: BoxDecoration(
              color: AppColors.surfaceLight,
              borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.lock_outline_rounded,
                  size: 14,
                  color: AppColors.textSecondary,
                ),
                const SizedBox(width: 6),
                const Text(
                  'HMAC-SHA256 Signed • Single-Use Token',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: AppDimensions.space8),

          Text(
            'Token: ${_maskToken(receipt.receiptToken)}',
            style: const TextStyle(
              fontSize: 11,
              fontFamily: 'monospace',
              color: AppColors.textMuted,
            ),
          ),
        ],
      ),
    );
  }

  String _maskToken(String token) {
    if (token.length <= 16) return token;
    return '${token.substring(0, 8)}...${token.substring(token.length - 8)}';
  }

  /// Payment Summary and Receipt Identifiers Card
  Widget _buildReceiptDetailsCard(QrReceiptModel receipt) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          _buildDetailRow(
            label: 'Receipt Number',
            value: receipt.receiptNo,
            valueKey: const Key('receipt_no_text'),
            isBold: true,
          ),
          const Divider(height: AppDimensions.space16, color: AppColors.borderLight),
          _buildDetailRow(
            label: 'Session ID',
            value: receipt.sessionId,
            valueKey: const Key('session_id_text'),
          ),
          const Divider(height: AppDimensions.space16, color: AppColors.borderLight),
          _buildDetailRow(
            label: 'Payment Method',
            value: receipt.paymentMethod,
            valueKey: const Key('payment_method_text'),
          ),
          const Divider(height: AppDimensions.space16, color: AppColors.borderLight),
          _buildDetailRow(
            label: 'Date & Time',
            value: _formatDateTime(receipt.paidAt ?? receipt.issuedAt),
            valueKey: const Key('paid_timestamp_text'),
          ),
          const Divider(height: AppDimensions.space16, color: AppColors.borderLight),
          _buildDetailRow(
            label: 'Total Amount Paid',
            value: 'PKR ${_formatCurrency(receipt.totalAmount)}',
            valueKey: const Key('total_amount_text'),
            isBold: true,
            valueColor: AppColors.primaryNavy,
            fontSize: 18,
          ),
        ],
      ),
    );
  }

  Widget _buildDetailRow({
    required String label,
    required String value,
    Key? valueKey,
    bool isBold = false,
    Color? valueColor,
    double fontSize = 14,
  }) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 13,
            color: AppColors.textSecondary,
            fontWeight: FontWeight.w500,
          ),
        ),
        Text(
          value,
          key: valueKey,
          style: TextStyle(
            fontSize: fontSize,
            color: valueColor ?? AppColors.textPrimary,
            fontWeight: isBold ? FontWeight.bold : FontWeight.w600,
          ),
        ),
      ],
    );
  }

  /// High-Contrast Turnstile Exit Instructions Card
  Widget _buildExitInstructionsCard() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.primaryNavy.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.primaryNavy.withValues(alpha: 0.2)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(AppDimensions.space8),
            decoration: BoxDecoration(
              color: AppColors.primaryNavy,
              borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
            ),
            child: const Icon(
              Icons.door_sliding_outlined,
              color: AppColors.textWhite,
              size: 22,
            ),
          ),
          const SizedBox(width: AppDimensions.space12),
          const Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Present at Store Exit Gate',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: AppColors.primaryNavy,
                  ),
                ),
                SizedBox(height: 4),
                Text(
                  'Show this digital QR code to the Gate Guard at the store exit door. The security guard will scan this code to verify your purchase and clear your exit.',
                  style: TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Expandable Itemized Products Section
  Widget _buildItemizedSection(QrReceiptModel receipt) {
    return Material(
      color: AppColors.cardWhite,
      borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          border: Border.all(color: AppColors.borderLight),
        ),
        child: Column(
          children: [
            ListTile(
              key: const Key('view_itemized_bill_button'),
              title: Text(
                'Itemized Bill (${receipt.items.length} ${receipt.items.length == 1 ? 'item' : 'items'}${receipt.itemCount != receipt.items.length ? ' • ${receipt.itemCount} units' : ''})',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                  color: AppColors.primaryNavy,
                ),
              ),
              trailing: Icon(
                _isItemizedExpanded ? Icons.expand_less_rounded : Icons.expand_more_rounded,
                color: AppColors.primaryNavy,
              ),
              onTap: () {
                setState(() {
                  _isItemizedExpanded = !_isItemizedExpanded;
                });
              },
            ),
            if (_isItemizedExpanded) ...[
              const Divider(height: 1, color: AppColors.borderLight),
              Padding(
                padding: const EdgeInsets.all(AppDimensions.space16),
                child: Column(
                  children: [
                    ...receipt.items.map((item) => Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${item.quantity}x ${item.name}',
                                      style: const TextStyle(
                                        fontSize: 13,
                                        color: AppColors.textPrimary,
                                      ),
                                    ),
                                    Text(
                                      'Unit price: PKR ${_formatCurrency(item.unitPrice)} | Tax ${_formatCurrency(item.taxRate * 100)}%',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: AppColors.textSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                'PKR ${_formatCurrency(item.totalPrice)}',
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                            ],
                          ),
                        )),
                    const Divider(height: AppDimensions.space16, color: AppColors.borderLight),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Subtotal',
                          style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                        ),
                        Text(
                          'PKR ${_formatCurrency(receipt.subtotal > 0 ? receipt.subtotal : receipt.items.fold(0.0, (acc, it) => acc + it.totalPrice))}',
                          style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    if (receipt.taxAmount > 0) Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Tax',
                          style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                        ),
                        Text(
                          'PKR ${_formatCurrency(receipt.taxAmount)}',
                          style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  /// Bottom Done & Export Action Buttons
  Widget _buildActionButtons(QrReceiptModel receipt) {
    return Column(
      children: [
        ElevatedButton(
          key: const Key('done_exit_button'),
          style: ElevatedButton.styleFrom(
            backgroundColor: AppColors.primaryNavy,
            minimumSize: const Size(double.infinity, AppDimensions.buttonHeight),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            ),
            elevation: 2,
          ),
          onPressed: () {
            if (widget.onDone != null) {
              widget.onDone!();
            } else {
              _goToThankYouScreen(_resolvedSession(receipt));
            }
          },
          child: const Text(
            'Done / Exit Store',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: AppColors.textWhite,
            ),
          ),
        ),
        if (widget.onViewThermalSlip != null) ...[
          const SizedBox(height: AppDimensions.space12),
          OutlinedButton.icon(
            key: const Key('view_thermal_slip_button'),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.primaryNavy,
              side: const BorderSide(color: AppColors.primaryNavy, width: 1.5),
              minimumSize: const Size(double.infinity, AppDimensions.buttonHeight),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
              ),
            ),
            onPressed: widget.onViewThermalSlip,
            icon: const Icon(Icons.receipt_long_rounded, size: 20),
            label: const Text(
              'View Thermal Slip',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ],
      ],
    );
  }
}
