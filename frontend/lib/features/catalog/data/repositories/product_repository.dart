import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dio/dio.dart';
import '../../../../core/checkout_api.dart';
import '../models/product_model.dart';
import '../../../../core/utils/barcode_validator.dart';

/// Abstract Product Catalog Repository
abstract class ProductRepository {
  Future<List<ProductModel>> getProducts({
    String? query,
    String? category,
    int limit = 20,
    int offset = 0,
  });

  Future<List<String>> getCategories();

  Future<ProductModel?> getProductByBarcode(String barcode);
}

/// Default implementation communicating with Cloud Firestore & Scan&Go Backend
/// with high-fidelity fallback to offline seeded Pakistani product catalog.
class DefaultProductRepository implements ProductRepository {
  final Dio _dio;
  final FirebaseFirestore? _providedStore;
  FirebaseFirestore get _firestore => _providedStore ?? FirebaseFirestore.instance;
  final String baseUrl;

  DefaultProductRepository({
    Dio? dio,
    FirebaseFirestore? firestore,
    String? baseUrl,
  })  : _providedStore = firestore,
        baseUrl = baseUrl ?? CheckoutApi.defaultBaseUrl,
        _dio = dio ??
            Dio(
              BaseOptions(
                baseUrl: baseUrl ?? CheckoutApi.defaultBaseUrl,
                connectTimeout: const Duration(seconds: 4),
                receiveTimeout: const Duration(seconds: 4),
              ),
            );

  static final List<ProductModel> fallbackProducts = [
    const ProductModel(
      barcode: '8964000101114',
      name: 'Shan Biryani Masala 50g',
      description: 'Traditional Pakistani biryani recipe mix with authentic aromatic spices.',
      category: 'Spices & Recipe Mixes',
      price: 130.0,
      stockQuantity: 250,
      unit: 'pack',
      imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000101121',
      name: 'Shan Korma Masala 50g',
      description: 'Rich gravy spice mix for classic Pakistani mutton/chicken korma.',
      category: 'Spices & Recipe Mixes',
      price: 130.0,
      stockQuantity: 200,
      unit: 'pack',
      imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000101138',
      name: 'Shan Nihari Masala 60g',
      description: 'Spicy slow-cooked beef stew mix with traditional herbs.',
      category: 'Spices & Recipe Mixes',
      price: 140.0,
      stockQuantity: 180,
      unit: 'pack',
      imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000201012',
      name: 'National Tomato Ketchup 500g',
      description: 'Rich tomato ketchup made from fresh Pakistani tomatoes.',
      category: 'Sauces & Condiments',
      price: 350.0,
      stockQuantity: 120,
      unit: 'bottle',
      imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000301019',
      name: 'Olper\'s Full Cream Milk 1L',
      description: '100% pure nutritious UHT homogenized milk.',
      category: 'Dairy & Breakfast',
      price: 290.0,
      stockQuantity: 300,
      unit: 'tetrapack',
      imageUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000301026',
      name: 'MilkPak UHT Milk 1 Litre',
      description: 'Nestle premium whole milk with rich natural dairy taste.',
      category: 'Dairy & Breakfast',
      price: 295.0,
      stockQuantity: 280,
      unit: 'tetrapack',
      imageUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000401016',
      name: 'Tapal Danedar Black Tea 450g',
      description: 'Granular premium Kenyan blend black tea with strong aroma.',
      category: 'Tea & Beverages',
      price: 680.0,
      stockQuantity: 160,
      unit: 'box',
      imageUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000601010',
      name: 'Pakola Ice Cream Soda 250ml',
      description: 'The national drink of Pakistan with distinct green ice cream flavor.',
      category: 'Tea & Beverages',
      price: 90.0,
      stockQuantity: 350,
      unit: 'can',
      imageUrl: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964000701031',
      name: 'Lays Masala Potato Chips 65g',
      description: 'Crispy potato wafers with zesty Pakistani masala seasoning.',
      category: 'Snacks & Confectionery',
      price: 100.0,
      stockQuantity: 220,
      unit: 'bag',
      imageUrl: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964001001017',
      name: 'Dalda Cooking Oil 1 Litre',
      description: 'Refined palm & canola blend enriched with Vitamins A, D, and E.',
      category: 'Cooking Oils & Ghee',
      price: 540.0,
      stockQuantity: 150,
      unit: 'pouch',
      imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964001301018',
      name: 'Dettol Antiseptic Liquid 250ml',
      description: 'Trusted antibacterial protection for first aid and surface hygiene.',
      category: 'Personal Care',
      price: 480.0,
      stockQuantity: 95,
      unit: 'bottle',
      imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
    ),
    const ProductModel(
      barcode: '8964001401015',
      name: 'Safeguard Pure White Soap 115g',
      description: 'Antibacterial germ defense bar soap with crisp clean fragrance.',
      category: 'Personal Care',
      price: 120.0,
      stockQuantity: 210,
      unit: 'bar',
      imageUrl: 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?auto=format&fit=crop&w=400&q=80',
    ),
  ];

  @override
  Future<List<ProductModel>> getProducts({
    String? query,
    String? category,
    int limit = 20,
    int offset = 0,
  }) async {
    // 1. Try querying Cloud Firestore directly
    try {
      Query collectionRef = _firestore.collection('products').where('is_active', isEqualTo: true);
      if (category != null && category.trim().isNotEmpty && category != 'All') {
        collectionRef = collectionRef.where('category', isEqualTo: category.trim());
      }
      final snapshot = await collectionRef.limit(limit).get().timeout(const Duration(seconds: 3));
      if (snapshot.docs.isNotEmpty) {
        final products = snapshot.docs.map((doc) {
          final data = Map<String, dynamic>.from(doc.data() as Map);
          data['barcode'] = doc.id;
          return ProductModel.fromJson(data);
        }).toList();

        if (query != null && query.trim().isNotEmpty) {
          final cleanQ = query.trim().toLowerCase();
          return products.where((p) =>
              p.name.toLowerCase().contains(cleanQ) ||
              p.description.toLowerCase().contains(cleanQ) ||
              p.category.toLowerCase().contains(cleanQ) ||
              p.barcode.contains(cleanQ)).toList();
        }
        return products;
      }
    } catch (_) {
      // Continue to API Gateway
    }

    try {
      final response = await _dio.get(
        '/products/search',
        queryParameters: {
          if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
          if (category != null && category.trim().isNotEmpty && category != 'All') 'category': category.trim(),
          'limit': limit,
          'offset': offset,
        },
      );

      if (response.statusCode == 200 && response.data['success'] == true) {
        final List items = response.data['data']['products'] ?? [];
        return items.map((json) => ProductModel.fromJson(json)).toList();
      }
    } catch (_) {
      // Offline fallback handling
    }

    // Apply filtering on fallback products
    Iterable<ProductModel> filtered = fallbackProducts.where((p) => p.isActive);

    if (category != null && category.trim().isNotEmpty && category != 'All') {
      final cleanCat = category.trim().toLowerCase();
      filtered = filtered.where((p) =>
          p.category.toLowerCase() == cleanCat ||
          p.category.toLowerCase().contains(cleanCat));
    }

    if (query != null && query.trim().isNotEmpty) {
      final cleanQ = query.trim().toLowerCase();
      filtered = filtered.where((p) =>
          p.name.toLowerCase().contains(cleanQ) ||
          p.description.toLowerCase().contains(cleanQ) ||
          p.category.toLowerCase().contains(cleanQ) ||
          p.barcode.contains(cleanQ));
    }

    return filtered.skip(offset).take(limit).toList();
  }

  @override
  Future<List<String>> getCategories() async {
    try {
      final response = await _dio.get('/products/categories');
      if (response.statusCode == 200 && response.data['success'] == true) {
        final List categories = response.data['data']['categories'] ?? [];
        final list = categories.map((c) => c['category'].toString()).toList();
        return ['All', ...list];
      }
    } catch (_) {
      // Offline fallback
    }

    final distinct = fallbackProducts.map((p) => p.category).toSet().toList()..sort();
    return ['All', ...distinct];
  }

  @override
  Future<ProductModel?> getProductByBarcode(String barcode) async {
    final cleanBarcode = barcode.trim();

    if (!BarcodeValidator.isLookupBarcode(cleanBarcode)) {
      throw const CheckoutException('Use a 13-digit EAN-13 product barcode.');
    }
    try {
      final response = await _dio.get('/products/$cleanBarcode');
      final body = response.data;
      final data = body is Map && body['success'] == true ? body['data'] : null;
      final record = data is Map ? data['product'] : null;
      if (record is! Map<String, dynamic> || record['barcode'] != cleanBarcode ||
          record['name'] is! String || (record['name'] as String).trim().isEmpty) {
        throw const CheckoutException('The store returned incomplete product details. Please scan again.');
      }
      final product = ProductModel.fromJson(record);
      if (!product.isActive) return null;
      if (!product.price.isFinite || product.price <= 0) {
        throw const CheckoutException('This product has no valid catalogue price.');
      }
      return product;
    } on DioException catch (error) {
      final body = error.response?.data;
      final detail = body is Map ? body['error'] : null;
      final code = detail is Map ? detail['code'] : null;
      if (error.response?.statusCode == 404 &&
          (code == 'PRODUCT_NOT_FOUND' || code == 'PRODUCT_INACTIVE')) return null;
      throw CheckoutException(error.response == null
          ? 'Could not reach the store catalogue. Check your connection and scan again.'
          : 'The store catalogue is unavailable. Please scan again in a moment.');
    }
  }
}
