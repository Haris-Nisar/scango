import 'package:dio/dio.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/data/repositories/session_repository.dart';

/// HTTP responses for session widget tests. Requests still use the real repository.
DefaultSessionRepository sessionGateway({SessionModel? initialSession}) {
  var session = initialSession ?? const SessionModel(
    sessionId: 'SE-123456-AU', customerUid: 'test', customerName: 'Test customer');
  final dio = Dio();
  dio.interceptors.add(InterceptorsWrapper(onRequest: (req, handler) {
    final path = req.uri.path;
    Map<String, dynamic> data = {'session': session.toJson()};
    if (path.endsWith('/cancel')) {
      session = session.copyWith(status: 'CANCELLED');
      data = {'session': session.toJson()};
    } else if (path == '/checkout/validate') {
      session = session.copyWith(isLocked: true, status: 'PENDING_PAYMENT');
      data = session.toJson();
    } else if (req.method == 'DELETE' || req.method == 'PATCH' || path.endsWith('/items')) {
      final items = <SessionItemModel>[];
      if (req.method != 'DELETE') {
        for (final item in session.items) {
          if (item.barcode != (req.data['barcode'] ?? req.uri.pathSegments.last)) {
            items.add(item);
            continue;
          }
          final qty = req.method == 'POST' ? item.quantity + (req.data['quantity'] as int) : req.data['quantity'] as int? ?? item.quantity + (req.data['delta'] as int);
          if (qty > 0) {
            items.add(SessionItemModel.fromJson({
            ...item.toJson(), 'quantity': qty, 'line_total': item.unitPrice * qty,
          }));
          }
        }
      }
      final subtotal = items.fold(0.0, (sum, item) => sum + item.totalPrice);
      session = session.copyWith(items: items, subtotal: subtotal, taxAmount: subtotal * 0.18,
        totalAmount: subtotal * 1.18);
      data = session.toJson();
    } else if (!(path.endsWith('/active') || path.endsWith('/start') || path.endsWith(session.sessionId))) {
      handler.reject(DioException(requestOptions: req, error: 'Unexpected test request: $path'));
      return;
    }
    handler.resolve(Response(requestOptions: req, statusCode: 200, data: {'success': true, 'data': data}));
  }));
  return DefaultSessionRepository(dio: dio, authToken: 'fixture', baseUrl: 'https://test.invalid', initialSession: initialSession);
}
