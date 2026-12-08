import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';

class CheckoutApi {
  static const configuredUrl = String.fromEnvironment('SCANGO_API_BASE_URL');
  final Dio _dio;
  final String baseUrl;
  final String? authToken;

  CheckoutApi({Dio? dio, this.baseUrl = configuredUrl, this.authToken})
      : _dio = dio ?? Dio();

  Future<Map<String, dynamic>> request(String method, String path,
      {Map<String, dynamic>? data}) async {
    if (baseUrl.isEmpty) throw StateError('SCANGO_API_BASE_URL is required');
    final token = authToken ?? await FirebaseAuth.instance.currentUser?.getIdToken();
    if (token == null) throw StateError('Please sign in to continue');
    final response = await _dio.request<Map<String, dynamic>>('$baseUrl$path',
        data: data, options: Options(method: method, headers: {'Authorization': 'Bearer $token'}));
    return response.data!['data'] as Map<String, dynamic>;
  }
}
