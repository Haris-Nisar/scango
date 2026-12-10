import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../catalog/data/models/product_model.dart';

/// Screen: Product Details & Add to Cart (Matching Panels 3 & 4)
class AddToCartSheet extends StatefulWidget {
  final ProductModel product;
  final FutureOr<void> Function(ProductModel product, int quantity, String notes)? onAddToCart;
  final VoidCallback? onDismiss;
  final int initialQuantity;

  static const Color brandNavy = Color(0xFF1A3D63);

  const AddToCartSheet({
    super.key,
    required this.product,
    this.onAddToCart,
    this.onDismiss,
    this.initialQuantity = 1,
  });

  static Future<bool?> show(
    BuildContext context, {
    required ProductModel product,
    FutureOr<void> Function(ProductModel product, int quantity, String notes)? onAddToCart,
    VoidCallback? onDismiss,
    int initialQuantity = 1,
  }) {
    return showModalBottomSheet<bool>(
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
  bool _isSuccess = false;

  static const Color brandNavy = Color(0xFF1A3D63);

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

  void _increment() {
    if (_quantity < widget.product.stockQuantity) {
      setState(() => _quantity++);
    }
  }

  void _decrement() {
    if (_quantity > 1) {
      setState(() => _quantity--);
    }
  }

  String _price(double amount) => amount.toStringAsFixed(amount == amount.roundToDouble() ? 0 : 2);

  double get _totalPrice => widget.product.price * _quantity;

  bool _saving = false;
  String? _error;

  Future<void> _confirmAddToCart() async {
    if (_saving || _isSuccess) return;
    setState(() { _saving = true; _error = null; });
    try {
      await widget.onAddToCart!(widget.product, _quantity, _notesController.text.trim());
    } catch (error) {
      if (mounted) setState(() { _saving = false; _error = error.toString(); });
      return;
    }
    if (!mounted) return;
    setState(() => _isSuccess = true);
    await Future<void>.delayed(const Duration(milliseconds: 700));
    if (mounted && ModalRoute.of(context)?.isCurrent == true) Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // 1. Top Navy Bar with Back Arrow and "Add to Cart"
          Container(
            height: 52,
            decoration: const BoxDecoration(
              color: brandNavy,
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                CircularBackButton(
                  size: 30,
                  iconSize: 18,
                  onPressed: () {
                    widget.onDismiss?.call();
                    Navigator.of(context).pop();
                  },
                ),
                const Expanded(
                  child: Center(
                    child: Text(
                      'Add to Cart',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 30), // balance back button
              ],
            ),
          ),

          // 2. Body: Success View (Panel 4) or Details View (Panel 3)
          if (_isSuccess)
            _buildSuccessView()
          else
            _buildCartFormView(bottomInset),
        ],
      ),
    );
  }

  /// Panel 3: Add to Cart Form View
  Widget _buildCartFormView(double bottomInset) {
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 20, 20, 20 + bottomInset),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Product Card with Image, Name, Price, and Close Icon
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: Colors.black12, width: 1.2),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Stack(
              alignment: Alignment.topCenter,
              children: [
                // Close button top-left
                Positioned(
                  left: 0,
                  top: 0,
                  child: GestureDetector(
                    onTap: () {
                      widget.onDismiss?.call();
                      Navigator.of(context).pop();
                    },
                    child: Container(
                      width: 24,
                      height: 24,
                      decoration: const BoxDecoration(
                        color: brandNavy,
                        shape: BoxShape.circle,
                      ),
                      alignment: Alignment.center,
                      child: const Icon(
                        Icons.close_rounded,
                        color: Colors.white,
                        size: 14,
                      ),
                    ),
                  ),
                ),

                // Center Image, Name & Price
                SizedBox(
                  width: double.infinity,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      const SizedBox(height: 8),
                      Container(
                        height: 90,
                        width: 120,
                        decoration: BoxDecoration(
                          color: Colors.grey.shade100,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: widget.product.imageUrl.isNotEmpty
                            ? ClipRRect(
                                borderRadius: BorderRadius.circular(10),
                                child: Image.network(
                                  widget.product.imageUrl,
                                  fit: BoxFit.cover,
                                  errorBuilder: (context, error, stackTrace) => _buildPlaceholderImage(),
                                ),
                              )
                            : _buildPlaceholderImage(),
                      ),
                      const SizedBox(height: 12),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        child: Text(
                          widget.product.name.toUpperCase(),
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                            letterSpacing: 0.3,
                          ),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Rs.${_price(widget.product.price)}',
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: Colors.black87,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          // Quantity Stepper Section
          const Center(
            child: Text(
              'Quantity',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.bold,
                color: Colors.black87,
              ),
            ),
          ),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              // Minus Button
              GestureDetector(
                onTap: _decrement,
                child: Container(
                  width: 44,
                  height: 38,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: brandNavy, width: 1.2),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(
                    Icons.remove_rounded,
                    color: brandNavy,
                    size: 18,
                  ),
                ),
              ),
              const SizedBox(width: 12),

              // Quantity Value
              Container(
                width: 44,
                height: 38,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.black26, width: 1),
                ),
                alignment: Alignment.center,
                child: Text(
                  '$_quantity',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
              ),
              const SizedBox(width: 12),

              // Plus Button (Solid Navy)
              GestureDetector(
                onTap: _increment,
                child: Container(
                  width: 44,
                  height: 38,
                  decoration: BoxDecoration(
                    color: brandNavy,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(
                    Icons.add_rounded,
                    color: Colors.white,
                    size: 18,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 16),

          // Optional Notes Section
          const Text(
            'Optional',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
            ),
          ),
          const SizedBox(height: 6),
          Container(
            height: 42,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.black26, width: 1),
            ),
            child: TextField(
              controller: _notesController,
              style: const TextStyle(fontSize: 13, color: Colors.black87),
              decoration: const InputDecoration(
                hintText: 'Add any Notes here...',
                hintStyle: TextStyle(fontSize: 12, color: Colors.black38),
                contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                border: InputBorder.none,
              ),
            ),
          ),

          const SizedBox(height: 22),

          if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
          // Solid Navy Add to Cart Button with Price
          GestureDetector(
            onTap: widget.onAddToCart == null || _saving ? null : _confirmAddToCart,
            child: Container(
              height: 48,
              decoration: BoxDecoration(
                color: brandNavy,
                borderRadius: BorderRadius.circular(10),
                boxShadow: [
                  BoxShadow(
                    color: brandNavy.withValues(alpha: 0.3),
                    blurRadius: 6,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  const Icon(Icons.shopping_cart_rounded, color: Colors.white, size: 20),
                  const SizedBox(width: 10),
                  Text(
                    _saving ? 'Adding...' : 'Add to Cart',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const Spacer(),
                  Text(
                    'Rs.${_price(_totalPrice)}',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Panel 4: Added to Cart Success View
  Widget _buildSuccessView() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 48),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
          Container(
            width: 68,
            height: 68,
            decoration: const BoxDecoration(
              color: brandNavy,
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.check_rounded,
              color: Colors.white,
              size: 40,
            ),
          ),
          const SizedBox(height: 20),
          const Text(
            'Added to Cart',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            '$_quantity x ${widget.product.name}',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 13,
              color: Colors.black54,
            ),
          ),
          const SizedBox(height: 20),
        ],
      ),
    ),
  );
}

  Widget _buildPlaceholderImage() {
    return Center(
      child: Icon(
        Icons.inventory_2_outlined,
        size: 38,
        color: brandNavy.withValues(alpha: 0.6),
      ),
    );
  }
}
