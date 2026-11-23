import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../scanner/presentation/screens/scan_screen.dart';
import '../../data/models/session_model.dart';
import '../bloc/session_bloc.dart';
import '../bloc/session_event.dart';
import '../bloc/session_state.dart';
import '../widgets/add_to_cart_confirmation_dialog.dart';

/// Screen CUST-13: Shopping Cart / Checkout Review Screen
/// (UI/Mobile/Checkout.png, Checkout-1.png to Checkout-4.png)
///
/// Features:
/// - Itemized basket list with thumbnails, product names, unit prices, and line totals.
/// - Interactive quantity steppers ([-] / [+]) and individual item deletion (X).
/// - Navy / White Order Summary card showing Subtotal, FBR GST (18%), and Grand Total.
/// - Clear Cart trigger with confirmation alert.
/// - End Session trigger with cancellation confirmation.
/// - Sticky bottom checkout action bar with total PKR amount.
class CartReviewScreen extends StatelessWidget {
  final SessionModel? initialSession;
  final VoidCallback? onCheckout;
  final VoidCallback? onScanProduct;

  const CartReviewScreen({
    super.key,
    this.initialSession,
    this.onCheckout,
    this.onScanProduct,
  });

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<SessionBloc, SessionState>(
      listener: (context, state) {
        if (state is SessionError) {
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
        SessionModel session;
        if (state is SessionActive) {
          session = state.session;
        } else if (initialSession != null) {
          session = initialSession!;
        } else {
          session = const SessionModel(
            sessionId: 'SE-DEMO-AU',
            customerUid: 'cust_demo',
            customerName: 'Valued Customer',
          );
        }

        final hasItems = session.items.isNotEmpty;

        return Scaffold(
          backgroundColor: AppColors.background,
          appBar: AppBar(
            backgroundColor: AppColors.cardWhite,
            elevation: 0.5,
            centerTitle: true,
            leading: IconButton(
              icon: const Icon(Icons.arrow_back_ios_new_rounded, color: AppColors.primaryNavy, size: 20),
              tooltip: 'Back',
              onPressed: () => Navigator.of(context).maybePop(),
            ),
            title: Column(
              children: [
                const Text(
                  'Shopping Cart',
                  style: TextStyle(
                    color: AppColors.primaryNavy,
                    fontSize: 18.0,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  session.sessionId,
                  style: const TextStyle(
                    color: AppColors.textMuted,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
            actions: [
              if (hasItems)
                IconButton(
                  icon: const Icon(Icons.delete_sweep_outlined, color: AppColors.alertRed, size: 22),
                  tooltip: 'Clear Cart',
                  onPressed: () => _confirmClearCart(context, session),
                ),
            ],
          ),
          body: hasItems
              ? _buildCartContent(context, session)
              : _buildEmptyState(context, session),
          bottomNavigationBar: hasItems ? _buildStickyCheckoutBar(context, session) : null,
        );
      },
    );
  }

  /// Empty Cart State View
  Widget _buildEmptyState(BuildContext context, SessionModel session) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AppDimensions.paddingLarge),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 110,
              height: 110,
              decoration: BoxDecoration(
                color: AppColors.primaryNavy.withValues(alpha: 0.08),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.shopping_cart_outlined,
                size: 56,
                color: AppColors.primaryNavy,
              ),
            ),
            const SizedBox(height: AppDimensions.space20),
            const Text(
              'Your Cart is Empty',
              style: TextStyle(
                fontSize: 20.0,
                fontWeight: FontWeight.bold,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: AppDimensions.space8),
            const Text(
              'You have no items in your shopping basket. Scan barcodes in-store to add products.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 14.0,
                color: AppColors.textSecondary,
                height: 1.4,
              ),
            ),
            const SizedBox(height: AppDimensions.space24),
            PrimaryButton(
              label: 'Scan Products',
              icon: const Icon(Icons.qr_code_scanner_rounded, color: AppColors.textWhite, size: 20),
              onPressed: () {
                if (onScanProduct != null) {
                  onScanProduct!();
                } else {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (scanCtx) => ScanScreen(
                        onAddToCart: (product, qty, notes) {
                          try {
                            context.read<SessionBloc>().add(
                                  SessionAddItemRequested(
                                    sessionId: session.sessionId,
                                    barcode: product.barcode,
                                    quantity: qty,
                                    notes: notes,
                                    productName: product.name,
                                  ),
                                );
                          } catch (_) {}
                          AddToCartConfirmationDialog.show(
                            scanCtx,
                            productName: product.name,
                            quantity: qty,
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
      ),
    );
  }

  /// Active Cart Scrollable Content
  Widget _buildCartContent(BuildContext context, SessionModel session) {
    return ListView(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
      children: [
        // Top header summary
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Cart Items (${session.itemCount})',
              style: const TextStyle(
                fontSize: 16.0,
                fontWeight: FontWeight.bold,
                color: AppColors.textPrimary,
              ),
            ),
            Text(
              '${session.items.length} ${session.items.length == 1 ? "Product" : "Products"}',
              style: const TextStyle(
                fontSize: 13.0,
                color: AppColors.textSecondary,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        const SizedBox(height: AppDimensions.space12),

        // List of Cart Item Cards
        ...session.items.map((item) => _buildCartItemCard(context, session, item)),

        const SizedBox(height: AppDimensions.space16),

        // Order Summary Card
        _buildOrderSummaryCard(session),

        const SizedBox(height: AppDimensions.space16),

        // Secondary Action Buttons: Clear Cart & End Session
        Row(
          children: [
            Expanded(
              child: PrimaryButton(
                label: 'Clear Cart',
                isOutlined: true,
                backgroundColor: AppColors.alertRed,
                textColor: AppColors.alertRed,
                icon: const Icon(Icons.delete_outline_rounded, color: AppColors.alertRed, size: 18),
                onPressed: () => _confirmClearCart(context, session),
              ),
            ),
            const SizedBox(width: AppDimensions.space12),
            Expanded(
              child: PrimaryButton(
                label: 'End Session',
                isOutlined: true,
                backgroundColor: AppColors.primaryNavy,
                textColor: AppColors.primaryNavy,
                icon: const Icon(Icons.close_rounded, color: AppColors.primaryNavy, size: 18),
                onPressed: () => _confirmEndSession(context, session),
              ),
            ),
          ],
        ),

        const SizedBox(height: AppDimensions.space24),
      ],
    );
  }

  /// Individual Product Card in Cart
  Widget _buildCartItemCard(
    BuildContext context,
    SessionModel session,
    SessionItemModel item,
  ) {
    return Container(
      margin: const EdgeInsets.only(bottom: AppDimensions.space12),
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6.0,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Product Thumbnail
              ClipRRect(
                borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
                child: Container(
                  width: 58,
                  height: 58,
                  color: AppColors.surfaceLight,
                  child: item.imageUrl != null && item.imageUrl!.isNotEmpty
                      ? Image.network(
                          item.imageUrl!,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) => const Icon(
                            Icons.shopping_bag_outlined,
                            color: AppColors.primaryNavy,
                            size: 28,
                          ),
                        )
                      : const Icon(
                          Icons.shopping_bag_outlined,
                          color: AppColors.primaryNavy,
                          size: 28,
                        ),
                ),
              ),
              const SizedBox(width: AppDimensions.space12),

              // Title, Unit Price & Notes
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                        height: 1.25,
                      ),
                    ),
                    const SizedBox(height: AppDimensions.space4),
                    Text(
                      'PKR ${item.unitPrice.toStringAsFixed(0)} / ${item.unit}',
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    if (item.notes != null && item.notes!.trim().isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        'Note: ${item.notes}',
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontStyle: FontStyle.italic,
                          color: AppColors.textMuted,
                        ),
                      ),
                    ],
                  ],
                ),
              ),

              // Remove Item Button (X)
              IconButton(
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
                icon: const Icon(Icons.close_rounded, size: 18, color: AppColors.textMuted),
                tooltip: 'Remove Item',
                onPressed: () => _confirmRemoveItem(context, session, item),
              ),
            ],
          ),

          const SizedBox(height: AppDimensions.space12),
          const Divider(height: 1, color: AppColors.borderLight),
          const SizedBox(height: AppDimensions.space12),

          // Stepper Controls on Left + Line Total on Right
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Quantity Stepper: [-] [qty] [+]
              Container(
                decoration: BoxDecoration(
                  color: AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                  border: Border.all(color: AppColors.borderLight),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    InkWell(
                      borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                      onTap: () {
                        if (item.quantity > 1) {
                          context.read<SessionBloc>().add(
                                SessionUpdateItemQuantityRequested(
                                  sessionId: session.sessionId,
                                  barcode: item.barcode,
                                  delta: -1,
                                ),
                              );
                        } else {
                          _confirmRemoveItem(context, session, item);
                        }
                      },
                      child: const Padding(
                        padding: EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        child: Icon(Icons.remove_rounded, size: 16, color: AppColors.primaryNavy),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: Text(
                        '${item.quantity}',
                        style: const TextStyle(
                          fontSize: 14.0,
                          fontWeight: FontWeight.bold,
                          color: AppColors.primaryNavy,
                        ),
                      ),
                    ),
                    InkWell(
                      borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                      onTap: () {
                        context.read<SessionBloc>().add(
                              SessionUpdateItemQuantityRequested(
                                sessionId: session.sessionId,
                                barcode: item.barcode,
                                delta: 1,
                              ),
                            );
                      },
                      child: const Padding(
                        padding: EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        child: Icon(Icons.add_rounded, size: 16, color: AppColors.primaryNavy),
                      ),
                    ),
                  ],
                ),
              ),

              // Line Total
              Text(
                'PKR ${item.totalPrice.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 16.0,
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

  /// Order Summary Card with Subtotal, GST, and Total
  Widget _buildOrderSummaryCard(SessionModel session) {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingLarge),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Order Summary',
            style: TextStyle(
              fontSize: 16.0,
              fontWeight: FontWeight.bold,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: AppDimensions.space12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Subtotal', style: TextStyle(color: AppColors.textSecondary, fontSize: 13.5)),
              Text('PKR ${session.subtotal.toStringAsFixed(0)}', style: const TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w600)),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('FBR GST (18%)', style: TextStyle(color: AppColors.textSecondary, fontSize: 13.5)),
              Text('PKR ${session.taxAmount.toStringAsFixed(0)}', style: const TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w600)),
            ],
          ),
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 8.0),
            child: Divider(height: 1, color: AppColors.borderLight),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Total Amount', style: TextStyle(color: AppColors.textPrimary, fontSize: 15.0, fontWeight: FontWeight.bold)),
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
        ],
      ),
    );
  }

  /// Sticky Bottom Checkout Bar
  Widget _buildStickyCheckoutBar(BuildContext context, SessionModel session) {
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
          label: 'Checkout (PKR ${session.totalAmount.toStringAsFixed(0)})',
          icon: const Icon(Icons.arrow_forward_rounded, color: AppColors.textWhite, size: 20),
          onPressed: () {
            if (onCheckout != null) {
              onCheckout!();
            } else {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('Proceeding to checkout with PKR ${session.totalAmount.toStringAsFixed(0)}'),
                  backgroundColor: AppColors.primaryNavy,
                  behavior: SnackBarBehavior.floating,
                ),
              );
            }
          },
        ),
      ),
    );
  }

  /// Dialog confirming single item removal
  void _confirmRemoveItem(BuildContext context, SessionModel session, SessionItemModel item) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusLarge)),
        title: const Text('Remove Item?'),
        content: Text('Remove "${item.name}" from your shopping cart?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.alertRed),
            onPressed: () {
              Navigator.pop(ctx);
              context.read<SessionBloc>().add(
                    SessionUpdateItemQuantityRequested(
                      sessionId: session.sessionId,
                      barcode: item.barcode,
                      quantity: 0,
                    ),
                  );
            },
            child: const Text('Remove', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  /// Dialog confirming clearing the entire cart
  void _confirmClearCart(BuildContext context, SessionModel session) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusLarge)),
        title: const Row(
          children: [
            Icon(Icons.warning_amber_rounded, color: AppColors.alertRed, size: 26),
            SizedBox(width: 8),
            Text('Clear Cart?'),
          ],
        ),
        content: const Text(
          'Are you sure you want to remove all items from your shopping basket? This cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Keep Items'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.alertRed),
            onPressed: () {
              Navigator.pop(ctx);
              context.read<SessionBloc>().add(
                    SessionClearCartRequested(sessionId: session.sessionId),
                  );
            },
            child: const Text('Clear All', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  /// Dialog confirming session termination
  void _confirmEndSession(BuildContext context, SessionModel session) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppDimensions.radiusLarge)),
        title: const Row(
          children: [
            Icon(Icons.cancel_outlined, color: AppColors.alertRed, size: 26),
            SizedBox(width: 8),
            Text('End Session?'),
          ],
        ),
        content: const Text(
          'Ending your session will clear all items and cancel the current shopping session.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.alertRed),
            onPressed: () {
              Navigator.pop(ctx);
              context.read<SessionBloc>().add(
                    SessionCancelRequested(sessionId: session.sessionId),
                  );
              Navigator.of(context).maybePop();
            },
            child: const Text('End Session', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }
}
