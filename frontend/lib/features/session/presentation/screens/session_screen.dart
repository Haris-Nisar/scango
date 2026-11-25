import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../catalog/data/models/product_model.dart';
import '../../../catalog/data/repositories/product_repository.dart';
import '../../../payment/presentation/screens/cash_checkout_screen.dart';
import '../../../scanner/presentation/screens/scan_screen.dart';
import '../../../scanner/presentation/widgets/manual_barcode_sheet.dart';
import '../../data/models/session_model.dart';
import '../bloc/session_bloc.dart';
import '../bloc/session_event.dart';
import '../bloc/session_state.dart';
import 'cart_review_screen.dart';
import 'pre_payment_receipt_screen.dart';

/// Screen CUST-07: Active Shopping Session (Matching Panel 1: Session Start)
class SessionScreen extends StatelessWidget {
  final SessionModel? initialSession;
  final VoidCallback? onScanProductTap;
  final VoidCallback? onViewCartTap;

  static const Color brandNavy = Color(0xFF1A3D63);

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
              backgroundColor: brandNavy,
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
        SessionModel session = initialSession ??
            const SessionModel(
              sessionId: '233689',
              customerUid: 'mock_usr',
              customerName: 'Customer',
            );

        if (state is SessionActive) {
          session = state.session;
        }

        final hasItems = session.items.isNotEmpty;

        return Scaffold(
          backgroundColor: Colors.white,
          body: SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 12.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 1. Top Navy Session ID Card (Panel 1)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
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
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        // Circular back navigation matching design
                        CircularBackButton(
                          size: 34,
                          iconSize: 20,
                          onPressed: () => Navigator.of(context).pop(),
                        ),
                        const SizedBox(width: 14),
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
                              session.sessionId,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  // 2. Ready to Shop Card
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: brandNavy, width: 1.5),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.04),
                          blurRadius: 6,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Ready to Shop',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Scan Product Barcodes to add your items to your cart.',
                          style: TextStyle(
                            fontSize: 12.5,
                            color: Colors.black54,
                            height: 1.3,
                          ),
                        ),
                        const SizedBox(height: 16),

                        // Scan Product Button with Camera & Arrow
                        GestureDetector(
                          onTap: () {
                            if (onScanProductTap != null) {
                              onScanProductTap!();
                            } else {
                              _navigateToScanner(context, session);
                            }
                          },
                          child: Container(
                            height: 46,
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
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            child: const Row(
                              children: [
                                Icon(Icons.photo_camera_rounded, color: Colors.white, size: 20),
                                Expanded(
                                  child: Center(
                                    child: Text(
                                      'Scan Product',
                                      style: TextStyle(
                                        color: Colors.white,
                                        fontSize: 14,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                ),
                                Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 20),
                              ],
                            ),
                          ),
                        ),

                        const SizedBox(height: 10),

                        // Secondary Actions: Enter Barcode Manually & Browse Store Catalog
                        Row(
                          children: [
                            // 1. Enter Barcode Manually
                            Expanded(
                              child: GestureDetector(
                                onTap: () => _openManualBarcodeEntry(context, session),
                                child: Container(
                                  height: 38,
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: brandNavy, width: 1.2),
                                  ),
                                  alignment: Alignment.center,
                                  child: const Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Icon(Icons.keyboard_alt_outlined, size: 16, color: brandNavy),
                                      SizedBox(width: 6),
                                      Text(
                                        'Enter Code',
                                        style: TextStyle(
                                          color: brandNavy,
                                          fontSize: 12,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),

                            // 2. Browse In-Store Catalog
                            Expanded(
                              child: GestureDetector(
                                onTap: () => _openInStoreCatalog(context, session),
                                child: Container(
                                  height: 38,
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(color: brandNavy, width: 1.2),
                                  ),
                                  alignment: Alignment.center,
                                  child: const Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Icon(Icons.menu_book_rounded, size: 16, color: brandNavy),
                                      SizedBox(width: 6),
                                      Text(
                                        'Browse Store',
                                        style: TextStyle(
                                          color: brandNavy,
                                          fontSize: 12,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  // 3. Cart Status Card
                  Expanded(
                    child: GestureDetector(
                      onTap: hasItems
                          ? () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => CartReviewScreen(initialSession: session),
                                ),
                              );
                            }
                          : null,
                      child: Container(
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: brandNavy, width: 1.5),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.04),
                              blurRadius: 6,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Image.asset(
                              'assets/images/cart2.png',
                              width: 64,
                              height: 64,
                              fit: BoxFit.contain,
                            ),
                            const SizedBox(height: 14),
                            Text(
                              hasItems
                                  ? 'Cart (${session.itemCount} ${session.itemCount == 1 ? 'item' : 'items'})'
                                  : 'Your Cart is Empty now!',
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.bold,
                                color: Colors.black87,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              hasItems
                                  ? 'Total: PKR ${session.totalAmount.toStringAsFixed(2)} • Tap to Review'
                                  : 'Scan your First Product to get started',
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontSize: 12.5,
                                color: Colors.black54,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 16),

                  // 4. Proceed to Checkout Button (Supports Pay Digital & Pay Cash)
                  GestureDetector(
                    onTap: () => _showCheckoutModeSheet(context, session),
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
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Text(
                            'Proceed to Checkout',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          if (hasItems) ...[
                            const SizedBox(width: 6),
                            Text(
                              '(PKR ${session.totalAmount.toStringAsFixed(0)})',
                              style: const TextStyle(
                                color: Colors.white70,
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                          const SizedBox(width: 8),
                          const Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 18),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 10),

                  // 5. End Session Button (Secondary Action)
                  GestureDetector(
                    onTap: () => _confirmEndSession(context, session),
                    child: Container(
                      height: 44,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: brandNavy.withValues(alpha: 0.5), width: 1.5),
                      ),
                      alignment: Alignment.center,
                      child: const Text(
                        'End Session',
                        style: TextStyle(
                          color: brandNavy,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 10),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  void _navigateToScanner(BuildContext context, SessionModel session) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ScanScreen(
          onAddToCart: (product, qty, notes) {
            context.read<SessionBloc>().add(
                  SessionAddItemRequested(
                    sessionId: session.sessionId,
                    barcode: product.barcode,
                    quantity: qty,
                    notes: notes,
                    productName: product.name,
                  ),
                );
          },
        ),
      ),
    );
  }

  void _confirmEndSession(BuildContext context, SessionModel session) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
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
              context.read<SessionBloc>().add(SessionCancelRequested(sessionId: session.sessionId));
            },
            child: const Text('End Session', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  void _openManualBarcodeEntry(BuildContext context, SessionModel session) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => ManualBarcodeSheet(
        onBarcodeSubmitted: (barcode) {
          Navigator.pop(ctx);
          context.read<SessionBloc>().add(
                SessionAddItemRequested(
                  sessionId: session.sessionId,
                  barcode: barcode,
                  quantity: 1,
                ),
              );
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Adding item barcode: $barcode...'),
              behavior: SnackBarBehavior.floating,
              backgroundColor: brandNavy,
              duration: const Duration(seconds: 2),
            ),
          );
        },
      ),
    );
  }

  void _openInStoreCatalog(BuildContext context, SessionModel session) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => _InStoreCatalogSheet(session: session),
    );
  }

  void _showCheckoutModeSheet(BuildContext context, SessionModel session) {
    if (session.items.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Your cart is empty. Scan an item before checking out.'),
          behavior: SnackBarBehavior.floating,
          duration: Duration(seconds: 2),
        ),
      );
      return;
    }

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: const EdgeInsets.all(20),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        ),
        child: SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Text(
                'Choose Checkout & Payment Mode',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: brandNavy,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 6),
              Text(
                'Total Payable: PKR ${session.totalAmount.toStringAsFixed(0)}',
                style: TextStyle(
                  fontSize: 14,
                  color: Colors.grey.shade600,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),

              // Option 1: Pay Digital (Instant Gateway)
              ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: const BorderSide(color: brandNavy, width: 1.5),
                ),
                leading: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: brandNavy.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.credit_card_rounded, color: brandNavy),
                ),
                title: const Text('Pay Digital (Instant Gateway)', style: TextStyle(fontWeight: FontWeight.bold)),
                subtitle: const Text('Receipt preview followed by JazzCash, EasyPaisa, Card gateway'),
                trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 16, color: brandNavy),
                onTap: () {
                  Navigator.pop(ctx);
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => PrePaymentReceiptScreen(session: session),
                    ),
                  );
                },
              ),

              const SizedBox(height: 12),

              // Option 2: Pay Cash / Physical Card at Counter
              ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(color: Colors.grey.shade300, width: 1.5),
                ),
                leading: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: Colors.green.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.point_of_sale_rounded, color: Colors.green),
                ),
                title: const Text('Pay Cash / Physical Card', style: TextStyle(fontWeight: FontWeight.bold)),
                subtitle: Text('Get 6-character Session ID (${session.sessionId}) to show cashier'),
                trailing: const Icon(Icons.arrow_forward_ios_rounded, size: 16),
                onTap: () {
                  Navigator.pop(ctx);
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => CashCheckoutScreen(session: session),
                    ),
                  );
                },
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }
}

class _InStoreCatalogSheet extends StatelessWidget {
  final SessionModel session;

  const _InStoreCatalogSheet({required this.session});

  @override
  Widget build(BuildContext context) {
    return Container(
      height: MediaQuery.of(context).size.height * 0.75,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Browse Store Items',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF1A3D63),
                ),
              ),
              IconButton(
                icon: const Icon(Icons.close_rounded),
                onPressed: () => Navigator.pop(context),
              ),
            ],
          ),
          const SizedBox(height: 8),
          const Text(
            'Select any product to add it directly to your in-store session cart:',
            style: TextStyle(fontSize: 12.5, color: Colors.black54),
          ),
          const SizedBox(height: 14),
          Expanded(
            child: FutureBuilder<List<ProductModel>>(
              future: DefaultProductRepository().getProducts(),
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Center(child: CircularProgressIndicator(color: Color(0xFF1A3D63)));
                }
                final products = snapshot.data ?? [];
                if (products.isEmpty) {
                  return const Center(child: Text('No store products found.'));
                }
                return ListView.separated(
                  itemCount: products.length,
                  separatorBuilder: (context, index) => const Divider(height: 1),
                  itemBuilder: (context, index) {
                    final prod = products[index];
                    return ListTile(
                      contentPadding: const EdgeInsets.symmetric(vertical: 4),
                      leading: ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          prod.imageUrl,
                          width: 44,
                          height: 44,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) => Container(
                            width: 44,
                            height: 44,
                            color: Colors.grey.shade100,
                            child: const Icon(Icons.shopping_bag_outlined, color: Color(0xFF1A3D63)),
                          ),
                        ),
                      ),
                      title: Text(prod.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5)),
                      subtitle: Text('${prod.category} • PKR ${prod.price.toStringAsFixed(0)}'),
                      trailing: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF1A3D63),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          minimumSize: Size.zero,
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        onPressed: () {
                          context.read<SessionBloc>().add(
                                SessionAddItemRequested(
                                  sessionId: session.sessionId,
                                  barcode: prod.barcode,
                                  quantity: 1,
                                  productName: prod.name,
                                ),
                              );
                          Navigator.pop(context);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text('${prod.name} added to your in-store cart!'),
                              behavior: SnackBarBehavior.floating,
                              backgroundColor: const Color(0xFF1A3D63),
                              duration: const Duration(seconds: 2),
                            ),
                          );
                        },
                        child: const Text('Add', style: TextStyle(color: Colors.white, fontSize: 12)),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
