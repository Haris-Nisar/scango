import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../catalog/data/models/product_model.dart';

/// Screen CUST-10: Product Details & Add to Cart Modal (UI/Mobile/Cart.png)
/// Bottom sheet modal displayed after barcode scan or manual entry, allowing
/// the customer to inspect product details, adjust quantity, add notes, and confirm.
class AddToCartSheet extends StatefulWidget {
  final ProductModel product;
  final void Function(ProductModel product, int quantity, String notes)? onAddToCart;
  final VoidCallback? onDismiss;
  final int initialQuantity;

  const AddToCartSheet({
    super.key,
    required this.product,
    this.onAddToCart,
    this.onDismiss,
    this.initialQuantity = 1,
  });

  /// Static helper to display the modal bottom sheet
  static Future<void> show(
    BuildContext context, {
    required ProductModel product,
    void Function(ProductModel product, int quantity, String notes)? onAddToCart,
    VoidCallback? onDismiss,
    int initialQuantity = 1,
  }) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => AddToCartSheet(
        product: product,
        onAddToCart: onAddToCart,
        onDismiss: onDismiss,
        initialQuantity: initialQuantity,
      ),
    );
  }

  @override
  State<AddToCartSheet> createState() => _AddToCartSheetState();
}

class _AddToCartSheetState extends State<AddToCartSheet> {
  late int _quantity;
  late final TextEditingController _notesController;

  @override
  void initState() {
    super.initState();
    _quantity = widget.initialQuantity < 1 ? 1 : widget.initialQuantity;
    _notesController = TextEditingController();
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  void _incrementQuantity() {
    if (_quantity < widget.product.stockQuantity) {
      HapticFeedback.selectionClick();
      setState(() {
        _quantity++;
      });
    }
  }

  void _decrementQuantity() {
    if (_quantity > 1) {
      HapticFeedback.selectionClick();
      setState(() {
        _quantity--;
      });
    }
  }

  double get _totalPrice => widget.product.price * _quantity;

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      decoration: const BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppDimensions.radiusPill),
        ),
      ),
      padding: EdgeInsets.only(
        left: AppDimensions.paddingLarge,
        right: AppDimensions.paddingLarge,
        top: AppDimensions.space16,
        bottom: AppDimensions.paddingLarge + bottomInset,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Drag Handle Bar
            Center(
              child: Container(
                width: 44,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: AppDimensions.space12),

            // Top Header: "< Add to Cart" with Close (X) button
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    IconButton(
                      icon: const Icon(
                        Icons.arrow_back_ios_new_rounded,
                        size: 18,
                        color: AppColors.primaryNavy,
                      ),
                      tooltip: 'Back',
                      onPressed: () {
                        widget.onDismiss?.call();
                        Navigator.of(context).pop();
                      },
                    ),
                    const SizedBox(width: AppDimensions.space4),
                    const Text(
                      'Add to Cart',
                      style: TextStyle(
                        color: AppColors.primaryNavy,
                        fontSize: 18.0,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
                IconButton(
                  icon: const Icon(
                    Icons.close_rounded,
                    color: AppColors.textSecondary,
                    size: 22,
                  ),
                  tooltip: 'Close Modal',
                  onPressed: () {
                    widget.onDismiss?.call();
                    Navigator.of(context).pop();
                  },
                ),
              ],
            ),
            const Divider(color: AppColors.borderLight, height: 16),

            // Product Hero Image Card
            Container(
              height: 150,
              decoration: BoxDecoration(
                color: AppColors.surfaceLight,
                borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                border: Border.all(color: AppColors.borderLight),
              ),
              child: widget.product.imageUrl.isNotEmpty
                  ? ClipRRect(
                      borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                      child: Image.network(
                        widget.product.imageUrl,
                        fit: BoxFit.contain,
                        errorBuilder: (context, error, stackTrace) => _buildFallbackImage(),
                      ),
                    )
                  : _buildFallbackImage(),
            ),
            const SizedBox(height: AppDimensions.space16),

            // Category & Stock Indicator
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppDimensions.space12,
                    vertical: AppDimensions.space4,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.primaryNavy.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                  ),
                  child: Text(
                    widget.product.category,
                    style: const TextStyle(
                      color: AppColors.primaryNavy,
                      fontSize: 12.0,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                Text(
                  widget.product.stockQuantity > 0
                      ? 'In Stock (${widget.product.stockQuantity})'
                      : 'Out of Stock',
                  style: TextStyle(
                    color: widget.product.stockQuantity > 0
                        ? AppColors.successGreen
                        : AppColors.alertRed,
                    fontSize: 12.0,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppDimensions.space8),

            // Product Title
            Text(
              widget.product.name,
              style: const TextStyle(
                color: AppColors.textPrimary,
                fontSize: 18.0,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: AppDimensions.space4),

            // Barcode Subtitle
            Text(
              'Barcode: ${widget.product.barcode}',
              style: const TextStyle(
                color: AppColors.textMuted,
                fontSize: 12.0,
                letterSpacing: 0.5,
              ),
            ),
            const SizedBox(height: AppDimensions.space12),

            // Unit Price Row
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Text(
                  'Rs. ${widget.product.price.toStringAsFixed(0)}',
                  style: const TextStyle(
                    color: AppColors.primaryNavy,
                    fontSize: 22.0,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(width: AppDimensions.space6),
                Text(
                  '/ ${widget.product.unit}',
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 13.0,
                  ),
                ),
              ],
            ),
            const Divider(color: AppColors.borderLight, height: 24),

            // Quantity Stepper Control
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Quantity',
                  style: TextStyle(
                    color: AppColors.textPrimary,
                    fontSize: 15.0,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Container(
                  decoration: BoxDecoration(
                    color: AppColors.surfaceLight,
                    borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                    border: Border.all(color: AppColors.borderLight),
                  ),
                  child: Row(
                    children: [
                      // Minus Button
                      IconButton(
                        icon: const Icon(Icons.remove_rounded),
                        iconSize: 20,
                        color: _quantity > 1 ? AppColors.primaryNavy : AppColors.textMuted,
                        onPressed: _quantity > 1 ? _decrementQuantity : null,
                        tooltip: 'Decrease quantity',
                      ),
                      // Quantity Number
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: AppDimensions.space12),
                        child: Text(
                          '$_quantity',
                          style: const TextStyle(
                            color: AppColors.primaryNavy,
                            fontSize: 16.0,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      // Plus Button
                      IconButton(
                        icon: const Icon(Icons.add_rounded),
                        iconSize: 20,
                        color: _quantity < widget.product.stockQuantity
                            ? AppColors.primaryNavy
                            : AppColors.textMuted,
                        onPressed: _quantity < widget.product.stockQuantity
                            ? _incrementQuantity
                            : null,
                        tooltip: 'Increase quantity',
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppDimensions.space16),

            // Notes / Special Instructions Field (CUST-10)
            const Text(
              'Notes (Optional)',
              style: TextStyle(
                color: AppColors.textPrimary,
                fontSize: 13.0,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: AppDimensions.space6),
            TextField(
              controller: _notesController,
              maxLines: 2,
              style: const TextStyle(fontSize: 14.0),
              decoration: InputDecoration(
                hintText: 'Add any Notes here....',
                hintStyle: const TextStyle(
                  color: AppColors.textMuted,
                  fontSize: 13.0,
                ),
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: AppDimensions.paddingMedium,
                  vertical: AppDimensions.space12,
                ),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                  borderSide: const BorderSide(color: AppColors.border),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                  borderSide: const BorderSide(color: AppColors.borderLight),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                  borderSide: const BorderSide(color: AppColors.primaryNavy, width: 1.5),
                ),
              ),
            ),
            const SizedBox(height: AppDimensions.space24),

            // Dynamic "Add to Cart | Rs.XXXX" Primary Button
            PrimaryButton(
              label: 'Add to Cart  |  Rs. ${_totalPrice.toStringAsFixed(0)}',
              icon: const Icon(Icons.shopping_cart_outlined, color: Colors.white, size: 20),
              onPressed: () {
                final notes = _notesController.text.trim();
                Navigator.of(context).pop();
                widget.onAddToCart?.call(widget.product, _quantity, notes);
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFallbackImage() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.shopping_bag_outlined,
            size: 48,
            color: AppColors.primaryNavy.withValues(alpha: 0.35),
          ),
          const SizedBox(height: 6),
          Text(
            'Product Preview',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12.0,
              color: AppColors.textSecondary.withValues(alpha: 0.7),
            ),
          ),
        ],
      ),
    );
  }
}
