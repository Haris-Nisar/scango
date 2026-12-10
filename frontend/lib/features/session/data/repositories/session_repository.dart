import 'package:dio/dio.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../../../../core/checkout_api.dart';
import '../models/session_model.dart';

/// Session Repository Contract
abstract class SessionRepository {
  Future<SessionModel> startSession({String? storeId});
  Future<SessionModel?> getActiveSession();
  Future<SessionModel> cancelSession(String sessionId, {String? reason});
  Future<SessionModel?> getSessionById(String sessionId);
  Future<SessionModel> addItemToCart(
    String sessionId, {
    required String barcode,
    double? expectedUnitPrice,
    int quantity = 1,
    String? notes,
  });
  Future<SessionModel> updateItemQuantity(
    String sessionId, {
    required String barcode,
    int? quantity,
    int? delta,
    String? notes,
  });
  Future<SessionModel> clearCart(String sessionId);
  Future<SessionModel> validateAndFreezeCart(String sessionId);

  /// Real-Time Session Document Stream
  /// Emits updates immediately when session lifecycle state changes (e.g. CASHIER CONFIRMATION -> PAID)
  Stream<SessionModel> streamSession(String sessionId);
}

class DefaultSessionRepository implements SessionRepository {
  final CheckoutApi _api;
  final FirebaseFirestore? _firestore;
  SessionModel? _cached;

  DefaultSessionRepository({Dio? dio, String baseUrl = CheckoutApi.configuredUrl, String? authToken,
      SessionModel? initialSession, this._firestore})
      : _api = CheckoutApi(dio: dio, baseUrl: baseUrl, authToken: authToken), _cached = initialSession;

  SessionModel _session(Map<String, dynamic> data) {
    final fields = data['session'] as Map<String, dynamic>? ?? data;
    return _cached = SessionModel.fromJson({
      if (_cached?.sessionId == fields['session_id']) ...?_cached?.toJson(),
      ...fields,
    });
  }

  @override
  Future<SessionModel> startSession({String? storeId}) async {
    try {
      return _session(await _api.request('POST', '/sessions/start',
          data: {'store_id': storeId ?? 'store_isb_f7'}));
    } on CheckoutException catch (error) {
      if (error.code != 'ACTIVE_SESSION_EXISTS') rethrow;
      final existing = await getActiveSession();
      if (existing == null || !existing.isActive || existing.isLocked) rethrow;
      return existing;
    }
  }

  @override
  Future<SessionModel?> getActiveSession() async {
    final result = await _api.request('GET', '/sessions/active');
    if (result['session'] == null) return _cached = null;
    return _session(result);
  }

  @override
  Future<SessionModel?> getSessionById(String sessionId) async =>
      _session(await _api.request('GET', '/sessions/$sessionId'));

  @override
  Future<SessionModel> cancelSession(String sessionId, {String? reason}) async =>
      _session(await _api.request('POST', '/sessions/$sessionId/cancel', data: {'reason': reason ?? 'USER_CANCELLED'}));

  @override
  Future<SessionModel> addItemToCart(String sessionId, {required String barcode, double? expectedUnitPrice, int quantity = 1, String? notes}) async =>
      _session(await _api.request('POST', '/sessions/$sessionId/items', data: {
        'expected_unit_price': ?expectedUnitPrice,
        'resume_shopping': true, 'barcode': barcode, 'quantity': quantity, 'notes': ?notes,
      }));

  @override
  Future<SessionModel> updateItemQuantity(String sessionId, {required String barcode, int? quantity, int? delta, String? notes}) async =>
      _session(await _api.request('PATCH', '/sessions/$sessionId/items/${Uri.encodeComponent(barcode)}', data: {
        'resume_shopping': true, 'quantity': ?quantity, 'delta': ?delta, 'notes': ?notes,
      }));

  @override
  Future<SessionModel> clearCart(String sessionId) async =>
      _session(await _api.request('DELETE', '/sessions/$sessionId/items', data: {'resume_shopping': true}));

  @override
  Future<SessionModel> validateAndFreezeCart(String sessionId) async =>
      _session(await _api.request('POST', '/checkout/validate', data: {'session_id': sessionId}));

  @override
  Stream<SessionModel> streamSession(String sessionId) =>
      (_firestore ?? FirebaseFirestore.instance).collection('shopping_sessions').doc(sessionId)
          .snapshots(includeMetadataChanges: true).where((snap) => snap.exists && !snap.metadata.isFromCache)
          .map((snap) => _session(snap.data()!));
}
