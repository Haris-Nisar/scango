import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../payment/presentation/screens/cash_checkout_screen.dart';
import '../../../payment/presentation/screens/payment_method_screen.dart';
import '../../../scanner/presentation/screens/scan_screen.dart';
import '../../data/models/session_model.dart';
import '../bloc/session_bloc.dart';
import '../bloc/session_event.dart';
import '../bloc/session_state.dart';

/// Screen: Shopping Cart & Checkout Review (Matching Image 1: Checkout & Scan counter)
class CartReviewScreen extends StatelessWidget {
  final SessionModel? initialSession;
  final VoidCallback? onCheckout;
  final VoidCallback? onScanProduct;

  static const Color brandNavy = Color(0xFF1A3D63);

  const CartReviewScreen({
    super.key,
    this.initialSession,
    this.onCheckout,
    this.onScanProduct,
  });

  String _price(double amount) =>
      amount.toStringAsFixed(amount == amount.roundToDouble() ? 0 : 2);

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<SessionBloc, SessionState>(
      listener: (context, state) {
        if (state is SessionInactive) {
          Navigator.of(context).popUntil((route) => route.isFirst);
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
        SessionModel session;
        if (state is SessionActive) {
          session = state.session;
        } else if (initialSession != null) {
          session = initialSession!;
        } else {
          // No real session: never fabricate one (it would let checkout run
          // against a non-existent session id).
          return Scaffold(
            backgroundColor: Colors.white,
            appBar: AppBar(
              backgroundColor: brandNavy,
              elevation: 0,
              leading: CircularBackButton(
                onPressed: () => Navigator.of(context).maybePop(),
              ),
              title: const Text(
                'Shopping Cart',
                style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
              ),
              centerTitle: true,
            ),
            body: Center(
              child: state is SessionLoading
                  ? const CircularProgressIndicator()
                  : const Padding(
                      padding: EdgeInsets.all(24),
                      child: Text(
                        'No active shopping session. Start a session to see your cart.',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 15, color: Colors.black54),
                      ),
                    ),
            ),
          );
        }

        final hasItems = session.items.isNotEmpty;

        return Scaffold(
          backgroundColor: Colors.white,
          appBar: AppBar(
            backgroundColor: brandNavy,
            elevation: 0,
            leading: CircularBackButton(
              onPressed: () => Navigator.of(context).maybePop(),
            ),
            title: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Shopping Cart',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 17.0,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  'Session: ${session.sessionId}',
                  style: const TextStyle(
                    color: Colors.white70,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
            centerTitle: true,
            actions: [
              if (hasItems && !session.isLocked)
                IconButton(
                  tooltip: 'Scan another product',
                  icon: const Icon(Icons.qr_code_scanner, color: Colors.white),
                  onPressed: () => _scanProduct(context, session),
                ),
            ],
          ),
          body: hasItems
              ? _buildCartContent(context, session)
              : _buildEmptyState(context, session),
          bottomNavigationBar:
              hasItems ? _buildStickyCheckoutBar(context, session) : null,
        );
      },
    );
  }

  void _scanProduct(BuildContext context, SessionModel session) {
    if (onScanProduct != null) {
      onScanProduct!();
      return;
    }
    final bloc = context.read<SessionBloc>();
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => ScanScreen(
        sessionId: session.sessionId,
        onAddToCart: (product, qty, notes) =>
            bloc.addScannedItem(session.sessionId, product.barcode, qty, notes, expectedUnitPrice: product.price),
      ),
    ));
  }

  Future<void> _editQuantity(BuildContext context, SessionModel session, SessionItemModel item) async {
    final form = GlobalKey<FormState>();
    int? quantity;
    final result = await showDialog<int>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: const Text('Update quantity'),
        content: Form(
          key: form,
          child: TextFormField(
            initialValue: item.quantity.toString(),
            autofocus: true,
            keyboardType: TextInputType.number,
            decoration: InputDecoration(labelText: 'Quantity', helperText: item.name),
            validator: (value) {
              quantity = int.tryParse(value?.trim() ?? '');
              return quantity == null || quantity! < 1 ? 'Enter a whole number of 1 or more.' : null;
            },
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialog), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (form.currentState!.validate()) Navigator.pop(dialog, quantity);
            },
            child: const Text('Update'),
          ),
        ],
      ),
    );
    if (context.mounted && result != null && result != item.quantity) {
      context.read<SessionBloc>().add(SessionUpdateItemQuantityRequested(
        sessionId: session.sessionId, barcode: item.barcode, quantity: result,
      ));
    }
  }

  /// Empty Cart State View
  Widget _buildEmptyState(BuildContext context, SessionModel session) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Image.asset(
              'assets/images/cart2.png',
              width: 72,
              height: 72,
              fit: BoxFit.contain,
            ),
            const SizedBox(height: 20),
            const Text(
              'Your Cart is Empty',
              style: TextStyle(
                fontSize: 18.0,
                fontWeight: FontWeight.bold,
                color: Colors.black87,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'You have no items in your shopping cart. Scan barcodes to add items.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13.5,
                color: Colors.black54,
              ),
            ),
            const SizedBox(height: 24),
            GestureDetector(
              onTap: () => _scanProduct(context, session),
              child: Container(
                height: 46,
                padding: const EdgeInsets.symmetric(horizontal: 24),
                decoration: BoxDecoration(
                  color: brandNavy,
                  borderRadius: BorderRadius.circular(10),
                ),
                alignment: Alignment.center,
                child: const Text(
                  'Scan Products',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Active Cart Scrollable Content (Matching Image 1: Checkout)
  Widget _buildCartContent(BuildContext context, SessionModel session) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
      children: [
        // List of Cart Item Cards
        ...session.items.map((item) => _buildCartItemCard(context, session, item)),

        const SizedBox(height: 16),

        // Order Summary Card (Solid Navy #1A3D63)
        _buildOrderSummaryCard(session),

        const SizedBox(height: 20),

        // Two Action Buttons: Clear Cart & End Session
        Row(
          children: [
            // Clear Cart (Red Outlined)
            Expanded(
              child: GestureDetector(
                onTap: () => _confirmClearCart(context, session),
                child: Container(
                  height: 44,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFE53935), width: 1.5),
                  ),
                  alignment: Alignment.center,
                  child: const Text(
                    'Clear Cart',
                    style: TextStyle(
                      color: Color(0xFFE53935),
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 14),

            // End Session (Solid Navy)
            Expanded(
              child: GestureDetector(
                onTap: () => _confirmEndSession(context, session),
                child: Container(
                  height: 44,
                  decoration: BoxDecoration(
                    color: brandNavy,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  alignment: Alignment.center,
                  child: const Text(
                    'End Session',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),

        const SizedBox(height: 16),
      ],
    );
  }

  /// Individual Product Card in Cart (Matching Image 1)
  Widget _buildCartItemCard(
    BuildContext context,
    SessionModel session,
    SessionItemModel item,
  ) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.black12, width: 1.2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6.0,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Product Thumbnail with Close (X) circle button on top-left
          Stack(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  width: 72,
                  height: 72,
                  color: Colors.grey.shade100,
                  child: item.imageUrl != null && item.imageUrl!.isNotEmpty
                      ? Image.network(
                          item.imageUrl!,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) =>
                              _buildItemPlaceholder(),
                        )
                      : _buildItemPlaceholder(),
                ),
              ),
              Positioned(
                left: 4,
                top: 4,
                child: GestureDetector(
                  key: Key('remove-${item.barcode}'),
                  onTap: () => _confirmRemoveItem(context, session, item),
                  child: Container(
                    width: 20,
                    height: 20,
                    decoration: const BoxDecoration(
                      color: brandNavy,
                      shape: BoxShape.circle,
                    ),
                    alignment: Alignment.center,
                    child: const Icon(
                      Icons.close_rounded,
                      color: Colors.white,
                      size: 12,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(width: 14),

          // Title, Price & Quantity Stepper
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.name.toUpperCase(),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                    letterSpacing: 0.2,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Rs.${_price(item.unitPrice)}',
                      style: const TextStyle(
                        fontSize: 14.0,
                        fontWeight: FontWeight.bold,
                        color: Colors.black87,
                      ),
                    ),
                    // Stepper: [-] [qty] [+]
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        // Minus
                        GestureDetector(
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
                          child: Container(
                            width: 32,
                            height: 28,
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(color: Colors.black26, width: 1),
                            ),
                            alignment: Alignment.center,
                            child: const Icon(
                              Icons.remove_rounded,
                              color: Colors.black54,
                              size: 16,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),

                        // Quantity
                        InkWell(
                          onTap: () => _editQuantity(context, session, item),
                          child: Tooltip(
                            message: 'Edit quantity',
                            child: Container(
                              width: 32,
                              height: 28,
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(color: Colors.black26, width: 1),
                              ),
                              alignment: Alignment.center,
                              child: Text(
                                '${item.quantity}',
                                style: const TextStyle(
                                  fontSize: 13.0,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.black87,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),

                        // Plus (Solid navy)
                        GestureDetector(
                          onTap: () {
                            context.read<SessionBloc>().add(
                                  SessionUpdateItemQuantityRequested(
                                    sessionId: session.sessionId,
                                    barcode: item.barcode,
                                    delta: 1,
                                  ),
                                );
                          },
                          child: Container(
                            width: 32,
                            height: 28,
                            decoration: BoxDecoration(
                              color: brandNavy,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            alignment: Alignment.center,
                            child: const Icon(
                              Icons.add_rounded,
                              color: Colors.white,
                              size: 16,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildItemPlaceholder() {
    return Container(
      color: const Color(0xFFF0F4F8),
      alignment: Alignment.center,
      child: const Icon(
        Icons.shopping_bag_outlined,
        color: brandNavy,
        size: 32,
      ),
    );
  }

  double _cartSubtotal(SessionModel session) => session.subtotal > 0
      ? session.subtotal
      : session.items.fold(0.0, (acc, it) => acc + it.totalPrice);

  /// Order Summary Card (Solid Navy #1A3D63)
  Widget _buildOrderSummaryCard(SessionModel session) {
    final subtotal = _cartSubtotal(session);
    final total = session.totalAmount > 0 ? session.totalAmount : subtotal + session.taxAmount;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
      decoration: BoxDecoration(
        color: brandNavy,
        borderRadius: BorderRadius.circular(14),
        boxShadow: [
          BoxShadow(
            color: brandNavy.withValues(alpha: 0.25),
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
                'Product Types',
                style: TextStyle(
                  color: Colors.white70,
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                ),
              ),
              Text(
                '${session.items.length} (${session.itemCount} items)',
                style: const TextStyle(
                  color: Colors.white70,
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Subtotal',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
              Text(
                'Rs.${_price(subtotal)}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (session.taxAmount > 0)
            Text('Included tax: Rs.${_price(session.taxAmount)}',
                style: const TextStyle(color: Colors.white)),
          const Divider(color: Colors.white38, height: 1),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Total',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 15,
                  fontWeight: FontWeight.bold,
                ),
              ),
              Text(
                'Rs.${_price(total)}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 15,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  /// Sticky Bottom Checkout Bar (Solid Navy #1A3D63)
  Widget _buildStickyCheckoutBar(BuildContext context, SessionModel session) {
    final total = session.totalAmount > 0 ? session.totalAmount : _cartSubtotal(session) + session.taxAmount;

    return Container(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
      color: Colors.white,
      child: SafeArea(
        top: false,
        child: GestureDetector(
          onTap: () => _showCheckoutConfirmation(context, session),
          child: Container(
            height: 50,
            decoration: BoxDecoration(
              color: brandNavy,
              borderRadius: BorderRadius.circular(12),
              boxShadow: [
                BoxShadow(
                  color: brandNavy.withValues(alpha: 0.3),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Checkout',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  '(Rs.${_price(total)})',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// Checkout Payment Choice Modal (Online Payment vs Payment at Cashier Counter)
  void _showCheckoutConfirmation(BuildContext context, SessionModel session) {
    final total = session.totalAmount > 0 ? session.totalAmount : _cartSubtotal(session) + session.taxAmount;

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        margin: const EdgeInsets.all(16),
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.12),
              blurRadius: 16,
              offset: const Offset(0, -2),
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Choose Payment Method',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Colors.black87,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Total : Rs.${_price(total)}',
              style: const TextStyle(
                fontSize: 14.5,
                fontWeight: FontWeight.bold,
                color: Colors.black87,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Select how you would like to complete your payment.',
              style: TextStyle(
                fontSize: 13,
                color: Colors.black54,
                height: 1.3,
              ),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: ElevatedButton.icon(
                key: const Key('online_payment_option'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: brandNavy,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                onPressed: () => _proceedToCheckout(
                  context,
                  ctx,
                  session,
                  onlinePayment: true,
                ),
                icon: const Icon(Icons.payment, size: 20),
                label: const Text(
                  'Online Payment',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                ),
              ),
            ),
            const SizedBox(height: 10),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: OutlinedButton.icon(
                key: const Key('cashier_counter_payment_option'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: brandNavy,
                  side: const BorderSide(color: brandNavy, width: 1.4),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                onPressed: () => _proceedToCheckout(
                  context,
                  ctx,
                  session,
                  onlinePayment: false,
                ),
                icon: const Icon(Icons.storefront_outlined, size: 20),
                label: const Text(
                  'Payment at Cashier Counter',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                ),
              ),
            ),
            const SizedBox(height: 6),
          ],
        ),
      ),
    );
  }

  Future<void> _proceedToCheckout(
    BuildContext context,
    BuildContext sheetContext,
    SessionModel session, {
    required bool onlinePayment,
  }) async {
    Navigator.pop(sheetContext);
    late final SessionModel frozen;
    try {
      frozen = await context.read<SessionBloc>().freezeForCheckout(session.sessionId);
    } catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Checkout failed: $error')),
        );
      }
      return;
    }
    if (!context.mounted) return;
    if (onCheckout != null) {
      onCheckout!();
      return;
    }
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => onlinePayment
          ? PaymentMethodScreen(session: frozen)
          : CashCheckoutScreen(session: frozen),
    ));
  }

  /// Dialog confirming single item removal
  void _confirmRemoveItem(
    BuildContext context,
    SessionModel session,
    SessionItemModel item,
  ) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: const Text('Remove Item?', style: TextStyle(fontWeight: FontWeight.bold)),
        content: Text('Remove "${item.name}" from your shopping cart?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFE53935)),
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

  /// Clear Cart confirmation
  void _confirmClearCart(BuildContext context, SessionModel session) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: const Text('Clear Shopping Cart?', style: TextStyle(fontWeight: FontWeight.bold)),
        content: const Text('Are you sure you want to remove all items from your shopping basket?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFE53935)),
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

  /// End Session confirmation
  void _confirmEndSession(BuildContext context, SessionModel session) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: const Text('End Session?', style: TextStyle(fontWeight: FontWeight.bold)),
        content: const Text('Are you sure you want to end your current shopping session?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Keep Shopping'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: brandNavy),
            onPressed: () {
              Navigator.pop(ctx);
              context.read<SessionBloc>().add(
                    SessionCancelRequested(sessionId: session.sessionId),
                  );
            },
            child: const Text('End Session', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }
}
