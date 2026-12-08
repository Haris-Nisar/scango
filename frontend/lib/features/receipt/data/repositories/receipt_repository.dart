import 'package:dio/dio.dart';
import '../../../../core/checkout_api.dart';
import '../models/qr_receipt_model.dart';

/// Receipt Repository Contract
/// Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14.5 & 19
abstract class ReceiptRepository {
  Future<QrReceiptModel> getReceipt(String sessionId);
  Future<QrReceiptModel> generateReceipt(String sessionId);
}

class DefaultReceiptRepository implements ReceiptRepository {
  final CheckoutApi _api;
  DefaultReceiptRepository({Dio? dio, String baseUrl = CheckoutApi.configuredUrl, String? authToken})
      : _api = CheckoutApi(dio: dio, baseUrl: baseUrl, authToken: authToken);

  @override
  Future<QrReceiptModel> getReceipt(String sessionId) async =>
      QrReceiptModel.fromJson(await _api.request('GET', '/receipts/$sessionId'));

  @override
  Future<QrReceiptModel> generateReceipt(String sessionId) async =>
      QrReceiptModel.fromJson(await _api.request('POST', '/receipts/generate', data: {'session_id': sessionId}));
}
