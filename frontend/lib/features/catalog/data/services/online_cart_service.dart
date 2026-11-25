import 'package:flutter/foundation.dart';
import '../models/product_model.dart';

class OnlineCartItem {
  final ProductModel product;
  int quantity;

  OnlineCartItem({required this.product, this.quantity = 1});

  double get totalPrice => product.price * quantity;
}

/// Dedicated in-memory & reactive Online Shopping Cart
/// Completely isolated from in-store retail sessions to eliminate cart conflict.
class OnlineCartService extends ChangeNotifier {
  static final OnlineCartService _instance = OnlineCartService._internal();
  factory OnlineCartService() => _instance;
  OnlineCartService._internal();

  final List<OnlineCartItem> _items = [];

  List<OnlineCartItem> get items => List.unmodifiable(_items);

  int get totalItemCount => _items.fold(0, (sum, it) => sum + it.quantity);

  double get subtotal => _items.fold(0.0, (sum, it) => sum + it.totalPrice);

  void addItem(ProductModel product, {int quantity = 1}) {
    final idx = _items.indexWhere((it) => it.product.id == product.id || it.product.barcode == product.barcode);
    if (idx >= 0) {
      _items[idx].quantity += quantity;
    } else {
      _items.add(OnlineCartItem(product: product, quantity: quantity));
    }
    notifyListeners();
  }

  void updateQuantity(String productId, int newQuantity) {
    if (newQuantity <= 0) {
      removeItem(productId);
      return;
    }
    final idx = _items.indexWhere((it) => it.product.id == productId || it.product.barcode == productId);
    if (idx >= 0) {
      _items[idx].quantity = newQuantity;
      notifyListeners();
    }
  }

  void removeItem(String productId) {
    _items.removeWhere((it) => it.product.id == productId || it.product.barcode == productId);
    notifyListeners();
  }

  void clear() {
    _items.clear();
    notifyListeners();
  }
}
