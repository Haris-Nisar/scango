import 'package:dio/dio.dart';
import '../../../../core/checkout_api.dart';
import '../models/cash_otp_model.dart';
import '../models/payment_method_option.dart';

/// Payment Repository Contract
/// Reference: docs/TECHNICAL_ARCHITECTURE.md Section 11 & 14
abstract class PaymentRepository {
  Future<CashOtpModel> requestCashOtp(String sessionId, {double? totalPayable});

  Future<Map<String, dynamic>> initiateOnlinePayment({
    required String sessionId,
    required PaymentChannel channel,
    required String mobileNumber,
    String? cnicLast4,
  });

  Future<Map<String, dynamic>> getPaymentStatus(String transactionId);
}

class DefaultPaymentRepository implements PaymentRepository {
  final CheckoutApi _api;
  DefaultPaymentRepository({Dio? dio, String baseUrl = CheckoutApi.configuredUrl, String? authToken})
      : _api = CheckoutApi(dio: dio, baseUrl: baseUrl, authToken: authToken);

  @override
  Future<CashOtpModel> requestCashOtp(String sessionId, {double? totalPayable}) async =>
      CashOtpModel.fromJson(await _api.request('POST', '/payments/cash/request-otp', data: {'session_id': sessionId}));

  @override
  Future<Map<String, dynamic>> initiateOnlinePayment({required String sessionId, required PaymentChannel channel,
      required String mobileNumber, String? cnicLast4}) {
    final gateway = switch (channel) {
      PaymentChannel.savedJazzCash => 'JAZZCASH',
      PaymentChannel.easyPaisa => 'EASYPAISA',
      PaymentChannel.creditDebitCard => 'CARD',
      PaymentChannel.hblBank => 'HBL',
      _ => throw UnsupportedError('Payment method unavailable'),
    };
    return _api.request('POST', '/payments/online/initiate', data: {
      'session_id': sessionId, 'gateway': gateway, if (mobileNumber.isNotEmpty) 'mobile_number': mobileNumber,
      'cnic_last4': ?cnicLast4,
    });
  }

  @override
  Future<Map<String, dynamic>> getPaymentStatus(String transactionId) =>
      _api.request('GET', '/payments/status/$transactionId');
}
