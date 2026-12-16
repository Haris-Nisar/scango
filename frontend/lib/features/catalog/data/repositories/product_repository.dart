import 'dart:convert';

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

/// Browse data only. Scans always perform a fresh authoritative lookup.
class DefaultProductRepository implements ProductRepository {
  final Dio _dio;
  final String baseUrl;
  final DateTime Function() _now;
  final _pages = <String, ({DateTime expires, String revision, List rows})>{};
  final _pending = <String, Future<List>>{};

  DefaultProductRepository({
    Dio? dio,
    String? baseUrl,
    DateTime Function()? now,
  }) : _now = now ?? DateTime.now,
       baseUrl = baseUrl ?? CheckoutApi.defaultBaseUrl,
       _dio =
           dio ??
           Dio(
             BaseOptions(
               baseUrl: baseUrl ?? CheckoutApi.defaultBaseUrl,
               connectTimeout: const Duration(seconds: 10),
               receiveTimeout: const Duration(seconds: 60),
             ),
           );

  Future<List> _browse(
    String path,
    String field,
    Map<String, dynamic> params,
    Duration ttl,
  ) {
    final key = jsonEncode([path, params]);
    return _pending.putIfAbsent(key, () async {
      final entry = _pages[key];
      final valid = entry != null && _now().isBefore(entry.expires);
      try {
        // Validate a cached page against the API's in-memory revision. A hit
        // transfers no product list and performs no Firestore reads.
        final response = await _dio.get(
          path,
          queryParameters: {...params, if (valid) 'revision': entry.revision},
        );
        final data = response.data['data'];
        if (valid && data['unchanged'] == true) return entry.rows;
        final rows = data[field] as List;
        final revision = data['revision'];
        if (revision is String && revision.isNotEmpty) {
          _pages.remove(key);
          if (_pages.length >= 32) _pages.remove(_pages.keys.first);
          _pages[key] = (
            expires: _now().add(ttl),
            revision: revision,
            rows: rows,
          );
        }
        return rows;
      } on DioException catch (e) {
        if (valid &&
            (e.response == null || (e.response?.statusCode ?? 0) >= 500)) {
          return entry.rows;
        }
        throw const CheckoutException(
          'Store catalogue unavailable. Please try again later.',
        );
      } finally {
        _pending.remove(key);
      }
    });
  }

  @override
  Future<List<ProductModel>> getProducts({
    String? query,
    String? category,
    int limit = 20,
    int offset = 0,
  }) async {
    final rows = await _browse('/products/search', 'products', {
      if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
      if (category != null && category.trim().isNotEmpty && category != 'All')
        'category': category.trim(),
      'limit': limit,
      'offset': offset,
    }, const Duration(minutes: 30));
    return rows.map((row) => ProductModel.fromJson(row)).toList();
  }

  @override
  Future<List<String>> getCategories() async {
    final rows = await _browse(
      '/products/categories',
      'categories',
      {},
      const Duration(hours: 1),
    );
    return ['All', ...rows.map((row) => row['category'].toString())];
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
      if (record is! Map<String, dynamic> ||
          record['barcode'] != cleanBarcode ||
          record['name'] is! String ||
          (record['name'] as String).trim().isEmpty) {
        throw const CheckoutException(
          'The store returned incomplete product details. Please scan again.',
        );
      }
      final product = ProductModel.fromJson(record);
      if (!product.isActive) return null;
      if (!product.price.isFinite || product.price <= 0) {
        throw const CheckoutException(
          'This product has no valid catalogue price.',
        );
      }
      return product;
    } on DioException catch (error) {
      final body = error.response?.data;
      final detail = body is Map ? body['error'] : null;
      final code = detail is Map ? detail['code'] : null;
      if (error.response?.statusCode == 404 &&
          (code == 'PRODUCT_NOT_FOUND' || code == 'PRODUCT_INACTIVE'))
        return null;
      throw CheckoutException(
        error.response == null
            ? 'Could not reach the store catalogue. Check your connection and scan again.'
            : 'The store catalogue is unavailable. Please scan again in a moment.',
      );
    }
  }
}
