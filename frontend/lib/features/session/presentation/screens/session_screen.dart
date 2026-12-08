import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../payment/presentation/screens/cash_checkout_screen.dart';
import '../../../scanner/presentation/screens/scan_screen.dart';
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
        final session = state is SessionActive ? state.session : initialSession;
        if (session == null) {
          return Scaffold(
            body: Center(child: state is SessionLoading
                ? const CircularProgressIndicator()
                : const Text('No active shopping session')),
          );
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
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.center,
                            children: [
                              const Text(
                                'Session ID',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                session.sessionId.replaceAll(RegExp(r'^SE-|-AU$', caseSensitive: false), '').trim(),
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 22,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 2.0,
                                ),
                              ),
                            ],
                          ),
                        ),
                        // Balance back button on left so title stays centered
                        const SizedBox(width: 34),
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
                      border: Border.all(color: brandNavy, width: 2.0),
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
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Scan Product Barcodes to add your items to your cart.',
                          style: TextStyle(
                            fontSize: 13,
                            color: Colors.black87,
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
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            child: const Row(
                              children: [
                                Icon(Icons.photo_camera_outlined, color: Colors.white, size: 24),
                                Expanded(
                                  child: Center(
                                    child: Text(
                                      'Scan Product',
                                      style: TextStyle(
                                        color: Colors.white,
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                                ),
                                Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 24),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 20),

                  // 3. Cart Status Card
                  Expanded(
                    child: GestureDetector(
                      onTap: hasItems
                          ? onViewCartTap ?? () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => BlocProvider.value(
                                    value: context.read<SessionBloc>(),
                                    child: CartReviewScreen(initialSession: session),
                                  ),
                                ),
                              );
                            }
                          : null,
                      child: Container(
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: brandNavy, width: 2.0),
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
                                fontSize: 16,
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
                                fontSize: 13,
                                color: Colors.black54,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 16),

                  // 4. Proceed to Checkout Button
                  GestureDetector(
                    onTap: () => _showCheckoutModeSheet(context, session),
                    child: Container(
                      height: 48,
                      decoration: BoxDecoration(
                        color: brandNavy,
                        borderRadius: BorderRadius.circular(10),
                        boxShadow: [
                          BoxShadow(
                            color: brandNavy.withValues(alpha: 0.28),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      alignment: Alignment.center,
                      child: const Text(
                        'Proceed to checkout',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 12),

                  // 5. End Session Button (Elevated White Button)
                  GestureDetector(
                    onTap: () => _confirmEndSession(context, session),
                    child: Container(
                      height: 48,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: Colors.grey.shade200, width: 1.0),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.08),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      alignment: Alignment.center,
                      child: const Text(
                        'End Session',
                        style: TextStyle(
                          color: Colors.black87,
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 12),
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

  Future<void> _showCheckoutModeSheet(BuildContext context, SessionModel session) async {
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

    try {
      session = await context.read<SessionBloc>().freezeForCheckout(session.sessionId);
    } catch (error) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Checkout failed: $error')));
      return;
    }
    if (!context.mounted) return;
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

              // Option 1: Pay with a mobile wallet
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
                title: const Text('Pay with a mobile wallet', style: TextStyle(fontWeight: FontWeight.bold)),
                subtitle: const Text('JazzCash or EasyPaisa'),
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

              // Option 2: Pay cash at the counter at Counter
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
                title: const Text('Pay cash at the counter', style: TextStyle(fontWeight: FontWeight.bold)),
                subtitle: const Text('Show your session ID and four-digit payment code to the cashier.'),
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
