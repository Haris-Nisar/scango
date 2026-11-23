import 'package:equatable/equatable.dart';
import '../../../session/data/models/session_model.dart';

/// Cryptographically Signed Digital QR Exit Receipt Model (EPIC-12: SG-037)
/// Adheres to Canonical Schema: docs/TECHNICAL_ARCHITECTURE.md Section 12.3 & 14.5
class QrReceiptModel extends Equatable {
  final String sessionId;
  final String receiptNo;
  final String receiptToken;
  final String rawQrPayload;
  final String signature;
  final double totalAmount;
  final double subtotal;
  final double taxAmount;
  final String paymentMethod;
  final DateTime? paidAt;
  final DateTime? issuedAt;
  final bool isRedeemed;
  final DateTime? clearedAt;
  final String? guardUid;
  final String customerName;
  final List<SessionItemModel> items;

  const QrReceiptModel({
    required this.sessionId,
    required this.receiptNo,
    required this.receiptToken,
    required this.rawQrPayload,
    required this.signature,
    required this.totalAmount,
    this.subtotal = 0.0,
    this.taxAmount = 0.0,
    this.paymentMethod = 'Hand Cash',
    this.paidAt,
    this.issuedAt,
    this.isRedeemed = false,
    this.clearedAt,
    this.guardUid,
    this.customerName = 'Muhammad Salman',
    this.items = const [],
  });

  int get itemCount => items.fold(0, (sum, item) => sum + item.quantity);

  factory QrReceiptModel.fromJson(Map<String, dynamic> json) {
    var rawItems = json['items'];
    List<SessionItemModel> parsedItems = [];
    if (rawItems is List) {
      parsedItems = rawItems
          .map((i) => SessionItemModel.fromJson(i as Map<String, dynamic>))
          .toList();
    }

    // Handle nested 'receipt' map or top-level receipt fields
    final receiptMap = (json['receipt'] as Map<String, dynamic>?) ?? json;

    final rawPaidAt = json['paid_at'] as String? ?? receiptMap['paid_at'] as String?;
    final rawIssuedAt = receiptMap['issued_at'] as String? ?? json['issued_at'] as String?;
    final rawClearedAt = receiptMap['cleared_at'] as String? ?? json['cleared_at'] as String?;

    return QrReceiptModel(
      sessionId: json['session_id'] as String? ?? receiptMap['session_id'] as String? ?? '',
      receiptNo: receiptMap['receipt_no'] as String? ?? json['receipt_no'] as String? ?? json['receipt_id'] as String? ?? '233689-SE',
      receiptToken: receiptMap['receipt_token'] as String? ?? json['receipt_token'] as String? ?? '',
      rawQrPayload: receiptMap['raw_qr_payload'] as String? ?? json['raw_qr_payload'] as String? ?? '',
      signature: receiptMap['signature'] as String? ?? json['signature'] as String? ?? '',
      totalAmount: (json['total_amount'] as num?)?.toDouble() ??
          (receiptMap['amount_settled'] as num?)?.toDouble() ??
          (receiptMap['total_amount'] as num?)?.toDouble() ??
          0.0,
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0.0,
      taxAmount: (json['tax'] as num?)?.toDouble() ?? (json['tax_amount'] as num?)?.toDouble() ?? 0.0,
      paymentMethod: json['payment_method'] as String? ?? receiptMap['payment_method'] as String? ?? 'Hand Cash',
      paidAt: rawPaidAt != null ? DateTime.tryParse(rawPaidAt) : null,
      issuedAt: rawIssuedAt != null ? DateTime.tryParse(rawIssuedAt) : null,
      isRedeemed: receiptMap['is_redeemed'] as bool? ?? json['is_redeemed'] as bool? ?? false,
      clearedAt: rawClearedAt != null ? DateTime.tryParse(rawClearedAt) : null,
      guardUid: receiptMap['guard_uid'] as String? ?? json['guard_uid'] as String?,
      customerName: json['customer_name'] as String? ?? 'Muhammad Salman',
      items: parsedItems,
    );
  }

  Map<String, dynamic> toJson() => {
        'session_id': sessionId,
        'receipt_no': receiptNo,
        'receipt_token': receiptToken,
        'raw_qr_payload': rawQrPayload,
        'signature': signature,
        'total_amount': totalAmount,
        'subtotal': subtotal,
        'tax_amount': taxAmount,
        'payment_method': paymentMethod,
        'paid_at': paidAt?.toIso8601String(),
        'issued_at': issuedAt?.toIso8601String(),
        'is_redeemed': isRedeemed,
        'cleared_at': clearedAt?.toIso8601String(),
        'guard_uid': guardUid,
        'customer_name': customerName,
        'items': items.map((i) => i.toJson()).toList(),
      };

  QrReceiptModel copyWith({
    String? sessionId,
    String? receiptNo,
    String? receiptToken,
    String? rawQrPayload,
    String? signature,
    double? totalAmount,
    double? subtotal,
    double? taxAmount,
    String? paymentMethod,
    DateTime? paidAt,
    DateTime? issuedAt,
    bool? isRedeemed,
    DateTime? clearedAt,
    String? guardUid,
    String? customerName,
    List<SessionItemModel>? items,
  }) {
    return QrReceiptModel(
      sessionId: sessionId ?? this.sessionId,
      receiptNo: receiptNo ?? this.receiptNo,
      receiptToken: receiptToken ?? this.receiptToken,
      rawQrPayload: rawQrPayload ?? this.rawQrPayload,
      signature: signature ?? this.signature,
      totalAmount: totalAmount ?? this.totalAmount,
      subtotal: subtotal ?? this.subtotal,
      taxAmount: taxAmount ?? this.taxAmount,
      paymentMethod: paymentMethod ?? this.paymentMethod,
      paidAt: paidAt ?? this.paidAt,
      issuedAt: issuedAt ?? this.issuedAt,
      isRedeemed: isRedeemed ?? this.isRedeemed,
      clearedAt: clearedAt ?? this.clearedAt,
      guardUid: guardUid ?? this.guardUid,
      customerName: customerName ?? this.customerName,
      items: items ?? this.items,
    );
  }

  @override
  List<Object?> get props => [
        sessionId,
        receiptNo,
        receiptToken,
        rawQrPayload,
        signature,
        totalAmount,
        subtotal,
        taxAmount,
        paymentMethod,
        paidAt,
        issuedAt,
        isRedeemed,
        clearedAt,
        guardUid,
        customerName,
        items,
      ];
}
