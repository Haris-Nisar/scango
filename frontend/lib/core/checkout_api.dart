import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';

class CheckoutApi {
  static const configuredUrl = String.fromEnvironment('SCANGO_API_BASE_URL');
  static String get defaultBaseUrl {
    if (configuredUrl.isNotEmpty) return configuredUrl;
    if (!kDebugMode) return 'https://scango-api-gateway.onrender.com/api/v1';
    final host = !kIsWeb && defaultTargetPlatform == TargetPlatform.android
        ? '10.0.2.2'
        : 'localhost';
    return 'http://$host:5000/api/v1';
  }

  final Dio _dio;
  final String baseUrl;
  final String? authToken;

  static Future<void> warmUp() async {
    if (configuredUrl.isEmpty) return;
    try {
      await Dio(BaseOptions(
        connectTimeout: const Duration(seconds: 10),
        receiveTimeout: const Duration(seconds: 60),
      )).get<dynamic>('$configuredUrl/health');
    } catch (_) {}
  }

  CheckoutApi({Dio? dio, String baseUrl = configuredUrl, this.authToken})
      : baseUrl = baseUrl.isEmpty ? defaultBaseUrl : baseUrl,
        _dio = dio ??
            Dio(
              BaseOptions(
                connectTimeout: const Duration(seconds: 10),
                receiveTimeout: Duration(seconds: Uri.tryParse(baseUrl.isEmpty ? defaultBaseUrl : baseUrl)?.host ==
                    'scango-api-gateway.onrender.com' ? 90 : 15),
                sendTimeout: const Duration(seconds: 10),
              ),
            );

  Future<Map<String, dynamic>> request(String method, String path,
      {Map<String, dynamic>? data}) async {
    final token = authToken ?? await FirebaseAuth.instance.currentUser?.getIdToken();
    if (token == null) throw StateError('Please sign in to continue');
    try {
      final response = await _dio.request<Map<String, dynamic>>('$baseUrl$path',
          data: data, options: Options(method: method, headers: {'Authorization': 'Bearer $token'}));
      return response.data!['data'] as Map<String, dynamic>;
    } on DioException catch (error) {
      final response = error.response;
      final body = response?.data;
      final detail = body is Map ? body['error'] : null;
      final message = detail is Map ? detail['message'] : null;
      if (response?.statusCode == 401) {
        throw const CheckoutException('Your sign-in could not be verified.');
      }
      if (response == null) {
        if (kDebugMode && !kIsWeb && defaultTargetPlatform == TargetPlatform.android &&
            Uri.tryParse(baseUrl)?.host == '127.0.0.1') {
          throw const CheckoutException('Reconnect the USB cable, enable USB debugging, and restore USB port forwarding on the PC. Then try again.');
        }
        throw const CheckoutException('The store server could not be reached. Check your connection and try again.');
      }
      if (detail is Map && detail['code'] == 'DATABASE_QUOTA') {
        throw const CheckoutException('The store database has reached its usage limit. Please try again later.', code: 'DATABASE_QUOTA');
      }
      if (detail is Map && detail['code'] == 'AUTH_VERIFICATION_UNAVAILABLE') {
        throw const CheckoutException('The store server could not verify your sign-in. Please try again later.');
      }
      if (message is String && message.isNotEmpty && (response.statusCode ?? 500) < 500) {
        throw CheckoutException(message, code: detail is Map ? detail['code'] as String? : null);
      }
      throw const CheckoutException('The store server could not complete the request. Please try again later.');
    }
  }
}

class CheckoutException implements Exception {
  final String message;
  final String? code;
  const CheckoutException(this.message, {this.code});

  @override
  String toString() => message;
}
