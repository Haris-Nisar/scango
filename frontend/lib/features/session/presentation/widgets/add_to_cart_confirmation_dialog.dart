import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';

/// Screen CUST-11: Add to Cart Confirmation Modal (UI/Mobile/Add to Cart.png)
/// Brief intermediate dialog with centered navy checkmark icon and item details.
/// Automatically dismisses after specified duration or on user tap.
class AddToCartConfirmationDialog extends StatefulWidget {
  final String productName;
  final int quantity;
  final Duration autoDismissDuration;
  final VoidCallback? onDismissed;

  const AddToCartConfirmationDialog({
    super.key,
    required this.productName,
    required this.quantity,
    this.autoDismissDuration = const Duration(milliseconds: 1600),
    this.onDismissed,
  });

  /// Static helper to display the dialog
  static Future<void> show(
    BuildContext context, {
    required String productName,
    required int quantity,
    Duration autoDismissDuration = const Duration(milliseconds: 1600),
  }) {
    return showDialog(
      context: context,
      barrierDismissible: true,
      barrierColor: Colors.black.withValues(alpha: 0.5),
      builder: (ctx) => AddToCartConfirmationDialog(
        productName: productName,
        quantity: quantity,
        autoDismissDuration: autoDismissDuration,
      ),
    );
  }

  @override
  State<AddToCartConfirmationDialog> createState() => _AddToCartConfirmationDialogState();
}

class _AddToCartConfirmationDialogState extends State<AddToCartConfirmationDialog>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _scaleAnimation;
  Timer? _dismissTimer;

  @override
  void initState() {
    super.initState();
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 400),
    );

    _scaleAnimation = CurvedAnimation(
      parent: _animController,
      curve: Curves.easeOutBack,
    );

    _animController.forward();

    if (widget.autoDismissDuration.inMilliseconds > 0) {
      _dismissTimer = Timer(widget.autoDismissDuration, () {
        if (mounted && Navigator.of(context).canPop()) {
          Navigator.of(context).pop();
          widget.onDismissed?.call();
        }
      });
    }
  }

  @override
  void dispose() {
    _dismissTimer?.cancel();
    _animController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Material(
        color: Colors.transparent,
        child: ScaleTransition(
          scale: _scaleAnimation,
          child: Container(
            width: 290,
            padding: const EdgeInsets.symmetric(
              horizontal: AppDimensions.paddingLarge,
              vertical: AppDimensions.space24,
            ),
            decoration: BoxDecoration(
              color: AppColors.cardWhite,
              borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.18),
                  blurRadius: 16.0,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Centered Navy Circular Checkmark Badge
                Container(
                  width: 68,
                  height: 68,
                  decoration: BoxDecoration(
                    color: AppColors.primaryNavy,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.primaryNavy.withValues(alpha: 0.3),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: const Icon(
                    Icons.check_rounded,
                    color: AppColors.textWhite,
                    size: 38,
                  ),
                ),
                const SizedBox(height: AppDimensions.space16),

                // Confirmation Heading
                const Text(
                  'Added to Cart',
                  style: TextStyle(
                    color: AppColors.primaryNavy,
                    fontSize: 20.0,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: AppDimensions.space8),

                // Product Detail Subtitle (e.g. "1 x Keratin Creamy Hair Mask")
                Text(
                  '${widget.quantity} x ${widget.productName}',
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 14.0,
                    fontWeight: FontWeight.w500,
                    height: 1.3,
                  ),
                ),
                const SizedBox(height: AppDimensions.space16),

                // Subtitle Dismiss Hint
                Text(
                  'Returning to shopping session...',
                  style: TextStyle(
                    color: AppColors.textMuted.withValues(alpha: 0.8),
                    fontSize: 11.5,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
