import '../../../../core/utils/image_url.dart';
import 'package:equatable/equatable.dart';

/// Product Entity Model representing a grocery item in Scan&Go catalog
class ProductModel extends Equatable {
  final String barcode;
  final String name;
  final String description;
  final String category;
  final double price;
  final double unitPrice;
  final double taxRate;
  final int stockQuantity;
  final String unit;
  final String imageUrl;
  final bool isActive;

  const ProductModel({
    required this.barcode,
    required this.name,
    this.description = '',
    required this.category,
    required this.price,
    double? unitPrice,
    this.taxRate = 0.0,
    this.stockQuantity = 100,
    this.unit = 'piece',
    this.imageUrl = '',
    this.isActive = true,
  }) : unitPrice = unitPrice ?? price;

  /// Unique identifier (alias for barcode)
  String get id => barcode;

  /// Formatted price string in PKR currency (e.g. "Rs. 130")
  String get formattedPrice => 'Rs. ${price.toStringAsFixed(0)}';

  factory ProductModel.fromJson(Map<String, dynamic> json) {
    final rawPrice = json['price'] ?? json['unit_price'] ?? 0;
    final parsedPrice = rawPrice is num ? rawPrice.toDouble() : double.tryParse(rawPrice.toString()) ?? 0.0;

    final rawUnitPrice = json['unit_price'] ?? json['price'] ?? 0;
    final parsedUnitPrice = rawUnitPrice is num ? rawUnitPrice.toDouble() : double.tryParse(rawUnitPrice.toString()) ?? parsedPrice;

    final rawTax = json['tax_rate'] ?? 0.0;
    final parsedTax = rawTax is num ? rawTax.toDouble() : double.tryParse(rawTax.toString()) ?? 0.0;

    final rawStock = json['stock_quantity'] ?? 100;
    final parsedStock = rawStock is int ? rawStock : int.tryParse(rawStock.toString()) ?? 100;

    return ProductModel(
      barcode: json['barcode']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      category: json['category']?.toString() ?? 'General',
      price: parsedPrice,
      unitPrice: parsedUnitPrice,
      taxRate: parsedTax,
      stockQuantity: parsedStock,
      unit: json['unit']?.toString() ?? 'piece',
      imageUrl: secureImageUrl(json['image_url']?.toString()),
      isActive: json['is_active'] != false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'barcode': barcode,
      'name': name,
      'description': description,
      'category': category,
      'price': price,
      'unit_price': unitPrice,
      'tax_rate': taxRate,
      'stock_quantity': stockQuantity,
      'unit': unit,
      'image_url': imageUrl,
      'is_active': isActive,
    };
  }

  ProductModel copyWith({
    String? barcode,
    String? name,
    String? description,
    String? category,
    double? price,
    double? unitPrice,
    double? taxRate,
    int? stockQuantity,
    String? unit,
    String? imageUrl,
    bool? isActive,
  }) {
    return ProductModel(
      barcode: barcode ?? this.barcode,
      name: name ?? this.name,
      description: description ?? this.description,
      category: category ?? this.category,
      price: price ?? this.price,
      unitPrice: unitPrice ?? this.unitPrice,
      taxRate: taxRate ?? this.taxRate,
      stockQuantity: stockQuantity ?? this.stockQuantity,
      unit: unit ?? this.unit,
      imageUrl: imageUrl ?? this.imageUrl,
      isActive: isActive ?? this.isActive,
    );
  }

  @override
  List<Object?> get props => [
        barcode,
        name,
        description,
        category,
        price,
        unitPrice,
        taxRate,
        stockQuantity,
        unit,
        imageUrl,
        isActive,
      ];
}
