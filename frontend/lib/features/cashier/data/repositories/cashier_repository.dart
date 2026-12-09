import 'package:dio/dio.dart';
import '../../../../core/checkout_api.dart';
import '../../../session/data/models/session_model.dart';

/// Cashier Operations Repository Contract
/// Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.4 & docs/FRONTEND_SPEC.md Screen CASH-01 & CASH-02
abstract class CashierRepository {
  Future<SessionModel> lookupSession(String query);

  Future<Map<String, dynamic>> verifyCashPayment({
    required String sessionId,
    required String paymentMethod,
    double? cashReceived,
  });
}

class DefaultCashierRepository implements CashierRepository {
  final CheckoutApi _api;
  DefaultCashierRepository({Dio? dio, String baseUrl = CheckoutApi.configuredUrl, String? authToken})
      : _api = CheckoutApi(dio: dio, baseUrl: baseUrl, authToken: authToken);

  @override
  Future<SessionModel> lookupSession(String query) async {
    final data = await _api.request('GET', '/cashier/lookup/${Uri.encodeComponent(query.trim())}');
    return SessionModel.fromJson(data['session'] as Map<String, dynamic>);
  }

  @override
  Future<Map<String, dynamic>> verifyCashPayment({required String sessionId, required String paymentMethod, double? cashReceived}) =>
      _api.request('POST', '/cashier/verify-payment', data: {
        'session_id': sessionId, 'payment_method': paymentMethod, 'cash_received': ?cashReceived,
      });
}
