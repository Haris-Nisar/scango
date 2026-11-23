import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:intl/intl.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../scanner/presentation/screens/scan_screen.dart';
import '../../data/models/session_model.dart';
import '../bloc/session_bloc.dart';
import '../bloc/session_event.dart';
import '../bloc/session_state.dart';
import '../widgets/add_to_cart_confirmation_dialog.dart';
import 'cart_review_screen.dart';

/// Screen CUST-07: Active Shopping Session (UI/Mobile/Session Start.png)
/// Primary in-store shopping dashboard displayed when customer begins a session.
class SessionScreen extends StatelessWidget {
  final SessionModel? initialSession;
  final VoidCallback? onScanProductTap;
  final VoidCallback? onViewCartTap;

  const SessionScreen({
    super.key,
    this.initialSession,
    this.onScanProductTap,
    this.onViewCartTap,
  });

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<SessionBloc, SessionState>(
      listener: (context, state) {
        if (state is SessionInactive) {
          Navigator.of(context).popUntil((route) => route.isFirst);
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(state.message ?? 'Shopping session ended.'),
              behavior: SnackBarBehavior.floating,
              backgroundColor: AppColors.primaryNavy,
            ),
          );
        } else if (state is SessionError) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(state.message),
              backgroundColor: AppColors.alertRed,
              behavior: SnackBarBehavior.floating,
            ),
          );
        }
      },
      builder: (context, state) {
        SessionModel? activeSession = initialSession;
        if (state is SessionActive) {
          activeSession = state.session;
        }

        if (state is SessionLoading && activeSession == null) {
          return const Scaffold(
            backgroundColor: AppColors.background,
            body: Center(
              child: CircularProgressIndicator(color: AppColors.primaryNavy),
            ),
          );
        }

        final session = activeSession ??
            SessionModel(
              sessionId: 'SE-233689-AU',
              customerUid: 'mock_usr',
              customerName: 'Muhammad Salman',
              startTime: DateTime.now(),
            );

        return Scaffold(
          backgroundColor: AppColors.background,
          appBar: AppBar(
            backgroundColor: AppColors.cardWhite,
            elevation: 0,
            leading: IconButton(
              icon: const Icon(Icons.arrow_back_ios_new_rounded, color: AppColors.textPrimary, size: 20),
              onPressed: () => Navigator.of(context).pop(),
              tooltip: 'Back to Store',
            ),
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Shopping Session',
                  style: TextStyle(
                    fontSize: 18.0,
                    fontWeight: FontWeight.bold,
                    color: AppColors.textPrimary,
                  ),
                ),
                Row(
                  children: [
                    const Icon(Icons.storefront_rounded, size: 13, color: AppColors.textSecondary),
                    const SizedBox(width: 4),
                    Text(
                      session.storeId == 'store_isb_f7'
                          ? 'Sector F-7, Islamabad'
                          : session.storeId,
                      style: const TextStyle(
                        fontSize: 12.0,
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.info_outline_rounded, color: AppColors.textSecondary),
                tooltip: 'Session Help',
                onPressed: () => _showSessionInfoDialog(context),
              ),
            ],
          ),
          body: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(
                horizontal: AppDimensions.paddingMedium,
                vertical: AppDimensions.paddingMedium,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 1. Navy Session Header Card
                  _buildSessionIdCard(session),

                  const SizedBox(height: AppDimensions.space16),

                  // 2. Ready to Shop Card
                  _buildReadyToShopCard(context, session),

                  const SizedBox(height: AppDimensions.space16),

                  // 3. Cart State: Empty state or Items summary
                  if (session.items.isEmpty)
                    _buildEmptyCartCard(context)
                  else
                    _buildCartSummaryCard(context, session),

                  const SizedBox(height: AppDimensions.space24),

                  // 4. End Session Button
                  _buildEndSessionButton(context, session),

                  const SizedBox(height: AppDimensions.space16),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  /// Navy Header Card with Active Session ID
  Widget _buildSessionIdCard(SessionModel session) {
    final startTimeStr = session.startTime != null
        ? DateFormat('hh:mm a').format(session.startTime!)
        : 'Just now';

    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingLarge),
      decoration: BoxDecoration(
        color: AppColors.primaryNavy,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        boxShadow: [
          BoxShadow(
            color: AppColors.primaryNavy.withValues(alpha: 0.35),
            blurRadius: 16.0,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.successGreen.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                  border: Border.all(color: AppColors.streamingGreen, width: 1),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 8,
                      height: 8,
                      decoration: const BoxDecoration(
                        color: AppColors.streamingGreen,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    const Text(
                      'ACTIVE SESSION',
                      style: TextStyle(
                        color: AppColors.textWhite,
                        fontSize: 11.0,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 0.8,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                'Started $startTimeStr',
                style: TextStyle(
                  color: AppColors.textWhite.withValues(alpha: 0.75),
                  fontSize: 12.0,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.space16),
          const Text(
            'Session ID',
            style: TextStyle(
              color: AppColors.textMuted,
              fontSize: 12.0,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            session.sessionId,
            style: const TextStyle(
              color: AppColors.textWhite,
              fontSize: 22.0,
              fontWeight: FontWeight.bold,
              letterSpacing: 1.1,
            ),
          ),
          const SizedBox(height: AppDimensions.space12),
          Divider(color: Colors.white.withValues(alpha: 0.15), height: 1),
          const SizedBox(height: AppDimensions.space12),
          Row(
            children: [
              const Icon(Icons.person_outline_rounded, size: 16, color: AppColors.textWhite),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  session.customerName,
                  style: const TextStyle(
                    color: AppColors.textWhite,
                    fontSize: 13.0,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
              Text(
                '${session.items.length} ${session.items.length == 1 ? "Item" : "Items"} in Cart',
                style: const TextStyle(
                  color: AppColors.textWhite,
                  fontSize: 13.0,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Ready to Shop Card with primary Scan Action
  Widget _buildReadyToShopCard(BuildContext context, SessionModel session) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingLarge),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10.0,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AppColors.primaryNavy.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                ),
                child: const Icon(
                  Icons.qr_code_scanner_rounded,
                  color: AppColors.primaryNavy,
                  size: 24,
                ),
              ),
              const SizedBox(width: AppDimensions.space12),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ready to Shop',
                      style: TextStyle(
                        fontSize: 17.0,
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    SizedBox(height: 2),
                    Text(
                      'Scan product barcodes in-store to add items',
                      style: TextStyle(
                        fontSize: 13.0,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.space16),
          PrimaryButton(
            label: 'Scan Product',
            icon: const Icon(
              Icons.camera_alt_outlined,
              color: AppColors.textWhite,
              size: 20,
            ),
            onPressed: () {
              if (onScanProductTap != null) {
                onScanProductTap!();
              } else {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (scanCtx) => ScanScreen(
                      onAddToCart: (product, quantity, notes) {
                        try {
                          context.read<SessionBloc>().add(
                                SessionAddItemRequested(
                                  sessionId: session.sessionId,
                                  barcode: product.barcode,
                                  quantity: quantity,
                                  notes: notes,
                                  productName: product.name,
                                ),
                              );
                        } catch (_) {}
                        AddToCartConfirmationDialog.show(
                          scanCtx,
                          productName: product.name,
                          quantity: quantity,
                        );
                      },
                    ),
                  ),
                );
              }
            },
          ),
        ],
      ),
    );
  }

  /// Empty Cart State (UI/Mobile/Session Start.png Card 2)
  Widget _buildEmptyCartCard(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppDimensions.paddingLarge,
        vertical: AppDimensions.space32,
      ),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 8.0,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            width: 88,
            height: 88,
            decoration: BoxDecoration(
              color: AppColors.surfaceLight,
              shape: BoxShape.circle,
              border: Border.all(
                color: AppColors.border.withValues(alpha: 0.4),
                width: 1.5,
              ),
            ),
            child: const Icon(
              Icons.shopping_cart_outlined,
              size: 42,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: AppDimensions.space20),
          const Text(
            'Your Cart is Empty now!',
            style: TextStyle(
              fontSize: 18.0,
              fontWeight: FontWeight.bold,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: AppDimensions.space8),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 12.0),
            child: Text(
              'Scan your First Product to get started with seamless self-checkout.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13.5,
                color: AppColors.textSecondary,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Cart Summary Card (When items exist in session - UI/Mobile/Cart with item.png CUST-12)
  Widget _buildCartSummaryCard(BuildContext context, SessionModel session) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingLarge),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10.0,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Cart Summary',
                style: TextStyle(
                  fontSize: 16.0,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.primaryNavy.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                ),
                child: Text(
                  '${session.itemCount} ${session.itemCount == 1 ? "Item" : "Items"}',
                  style: const TextStyle(
                    color: AppColors.primaryNavy,
                    fontSize: 12.0,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.space12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Subtotal',
                style: TextStyle(
                  color: AppColors.textSecondary,
                  fontSize: 13.5,
                ),
              ),
              Text(
                'PKR ${session.subtotal.toStringAsFixed(0)}',
                style: const TextStyle(
                  color: AppColors.textPrimary,
                  fontWeight: FontWeight.w600,
                  fontSize: 14.0,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'FBR GST (18%)',
                style: TextStyle(
                  color: AppColors.textSecondary,
                  fontSize: 13.5,
                ),
              ),
              Text(
                'PKR ${session.taxAmount.toStringAsFixed(0)}',
                style: const TextStyle(
                  color: AppColors.textPrimary,
                  fontWeight: FontWeight.w600,
                  fontSize: 14.0,
                ),
              ),
            ],
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8.0),
            child: Divider(height: 1, color: AppColors.borderLight),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Total Amount',
                style: TextStyle(
                  color: AppColors.textPrimary,
                  fontSize: 15.0,
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(
                'PKR ${session.totalAmount.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 18.0,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.space16),
          PrimaryButton(
            label: 'View Cart (${session.itemCount})',
            icon: const Icon(
              Icons.shopping_bag_outlined,
              color: AppColors.textWhite,
              size: 18,
            ),
            onPressed: () {
              if (onViewCartTap != null) {
                onViewCartTap!();
              } else {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => BlocProvider.value(
                      value: context.read<SessionBloc>(),
                      child: CartReviewScreen(initialSession: session),
                    ),
                  ),
                );
              }
            },
          ),
        ],
      ),
    );
  }

  /// End Session Action Button
  Widget _buildEndSessionButton(BuildContext context, SessionModel session) {
    return PrimaryButton(
      label: 'End Session',
      isOutlined: true,
      backgroundColor: AppColors.alertRed,
      textColor: AppColors.alertRed,
      icon: const Icon(
        Icons.cancel_outlined,
        color: AppColors.alertRed,
        size: 18,
      ),
      onPressed: () => _confirmEndSession(context, session),
    );
  }

  /// Confirmation Dialog for Session Cancellation
  void _confirmEndSession(BuildContext context, SessionModel session) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        ),
        title: const Row(
          children: [
            Icon(Icons.warning_amber_rounded, color: AppColors.alertRed, size: 28),
            SizedBox(width: 8),
            Text(
              'End Session?',
              style: TextStyle(
                fontSize: 18.0,
                fontWeight: FontWeight.bold,
                color: AppColors.textPrimary,
              ),
            ),
          ],
        ),
        content: const Text(
          'Are you sure you want to end this shopping session? Any scanned items will be cleared and the session will be cancelled.',
          style: TextStyle(
            fontSize: 14.0,
            color: AppColors.textSecondary,
            height: 1.4,
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text(
              'Keep Shopping',
              style: TextStyle(
                color: AppColors.textSecondary,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.alertRed,
              foregroundColor: AppColors.textWhite,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
              ),
            ),
            onPressed: () {
              Navigator.pop(ctx);
              context.read<SessionBloc>().add(
                    SessionCancelRequested(
                      sessionId: session.sessionId,
                      reason: 'USER_CANCELLED',
                    ),
                  );
            },
            child: const Text('End Session'),
          ),
        ],
      ),
    );
  }

  void _showSessionInfoDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        ),
        title: const Text('About In-Store Shopping'),
        content: const Text(
          '• Point your camera at product barcodes to scan.\n'
          '• Tax (18% GST) is computed dynamically.\n'
          '• Unpaid sessions inactive for > 90 min expire automatically.\n'
          '• Pay via JazzCash, EasyPaisa, or at the Cashier counter.',
          style: TextStyle(height: 1.5, fontSize: 13.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Got it'),
          ),
        ],
      ),
    );
  }
}
