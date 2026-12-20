import '../../../../core/utils/image_url.dart';
import 'package:equatable/equatable.dart';

/// Single scanned item in shopping cart session
class SessionItemModel extends Equatable {
  final String barcode;
  final String name;
  final double unitPrice;
  final int quantity;
  final double totalPrice;
  final String? imageUrl;
  final String? category;
  final String? notes;
  final double taxRate;
  final String unit;

  const SessionItemModel({
    required this.barcode,
    required this.name,
    required this.unitPrice,
    required this.quantity,
    required this.totalPrice,
    this.imageUrl,
    this.category,
    this.notes,
    this.taxRate = 0.0,
    this.unit = 'piece',
  });

  factory SessionItemModel.fromJson(Map<String, dynamic> json) {
    final unitPrice = (json['unit_price'] as num?)?.toDouble() ??
        (json['price'] as num?)?.toDouble() ??
        0.0;
    final quantity = json['quantity'] as int? ?? 1;
    final totalPrice = (json['line_total'] as num?)?.toDouble() ??
        (json['total_price'] as num?)?.toDouble() ??
        (unitPrice * quantity);

    return SessionItemModel(
      barcode: json['barcode'] as String? ?? '',
      name: json['name'] as String? ?? '',
      unitPrice: unitPrice,
      quantity: quantity,
      totalPrice: totalPrice,
      imageUrl: secureImageUrl(json['image_url'] as String?),
      category: json['category'] as String?,
      notes: json['notes'] as String?,
      taxRate: (json['tax_rate'] as num?)?.toDouble() ?? 0.0,
      unit: json['unit'] as String? ?? 'piece',
    );
  }

  Map<String, dynamic> toJson() => {
        'barcode': barcode,
        'name': name,
        'unit_price': unitPrice,
        'quantity': quantity,
        'total_price': totalPrice,
        'line_total': totalPrice,
        'image_url': imageUrl,
        'category': category,
        'notes': notes,
        'tax_rate': taxRate,
        'unit': unit,
      };

  @override
  List<Object?> get props => [
        barcode,
        name,
        unitPrice,
        quantity,
        totalPrice,
        imageUrl,
        category,
        notes,
        taxRate,
        unit,
      ];
}

/// Master Retail Shopping Session Model (EPIC-06)
/// Adheres to Canonical Firestore Schema: docs/TECHNICAL_ARCHITECTURE.md Section 12.3
class SessionModel extends Equatable {
  final String sessionId;
  final String customerUid;
  final String customerName;
  final String storeId;
  final String status;
  final double subtotal;
  final double taxAmount;
  final double totalAmount;
  final String currency;
  final List<SessionItemModel> items;
  final DateTime? startTime;
  final DateTime? endTime;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final bool isLocked;
  final String? cancelReason;
  final Map<String, dynamic>? receipt;
  final Map<String, dynamic>? payment;

  const SessionModel({
    required this.sessionId,
    required this.customerUid,
    required this.customerName,
    this.storeId = 'store_isb_f7',
    this.status = 'ACTIVE',
    this.subtotal = 0.0,
    this.taxAmount = 0.0,
    this.totalAmount = 0.0,
    this.currency = 'PKR',
    this.items = const [],
    this.startTime,
    this.endTime,
    this.createdAt,
    this.updatedAt,
    this.isLocked = false,
    this.cancelReason,
    this.receipt,
    this.payment,
  });

  bool get isActive => status == 'ACTIVE' || status == 'PENDING_PAYMENT';
  bool get isPaid => status == 'PAID' || status == 'EXIT_CLEARED';
  bool get isEmpty => items.isEmpty;
  int get itemCount => items.fold(0, (sum, item) => sum + item.quantity);

  SessionModel previewQuantities(Map<String, int> quantities) {
    final lines = <SessionItemModel>[];
    var grossCents = 0;
    var taxCents = 0;
    for (final item in items) {
      final quantity = quantities[item.barcode] ?? item.quantity;
      if (quantity == 0) continue;
      final changed = quantity != item.quantity;
      final cents = ((changed ? item.unitPrice * quantity : item.totalPrice) * 100).round();
      final rate = (item.taxRate * 10000).round();
      grossCents += cents;
      taxCents += (cents * rate / (10000 + rate)).round();
      lines.add(changed ? SessionItemModel.fromJson({
        ...item.toJson(), 'quantity': quantity, 'line_total': cents / 100,
      }) : item);
    }
    return copyWith(items: lines, subtotal: (grossCents - taxCents) / 100,
        taxAmount: taxCents / 100, totalAmount: grossCents / 100);
  }

  factory SessionModel.fromJson(Map<String, dynamic> json) {
    var rawItems = json['items'];
    List<SessionItemModel> parsedItems = [];
    if (rawItems is List) {
      parsedItems = rawItems
          .map((i) => SessionItemModel.fromJson(i as Map<String, dynamic>))
          .toList();
    }

    return SessionModel(
      sessionId: json['session_id'] as String? ?? '',
      customerUid: json['customer_uid'] as String? ?? '',
      customerName: json['customer_name'] as String? ?? 'Valued Customer',
      storeId: json['store_id'] as String? ?? 'store_isb_f7',
      status: json['status'] as String? ?? 'ACTIVE',
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0.0,
      taxAmount: (json['tax_amount'] as num?)?.toDouble() ?? 0.0,
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0.0,
      currency: json['currency'] as String? ?? 'PKR',
      items: parsedItems,
      startTime: json['start_time'] != null
          ? DateTime.tryParse(json['start_time'] as String)
          : null,
      endTime: json['end_time'] != null
          ? DateTime.tryParse(json['end_time'] as String)
          : null,
      createdAt: json['created_at'] != null
          ? DateTime.tryParse(json['created_at'] as String)
          : null,
      updatedAt: json['updated_at'] != null
          ? DateTime.tryParse(json['updated_at'] as String)
          : null,
      isLocked: json['is_locked'] as bool? ?? false,
      cancelReason: json['cancel_reason'] as String?,
      receipt: json['receipt'] as Map<String, dynamic>?,
      payment: json['payment'] as Map<String, dynamic>? ?? (json['payment_status'] == null ? null : {'status': json['payment_status'], 'method': json['payment_method']}),
    );
  }

  Map<String, dynamic> toJson() => {
        'session_id': sessionId,
        'customer_uid': customerUid,
        'customer_name': customerName,
        'store_id': storeId,
        'status': status,
        'subtotal': subtotal,
        'tax_amount': taxAmount,
        'total_amount': totalAmount,
        'currency': currency,
        'items': items.map((i) => i.toJson()).toList(),
        'start_time': startTime?.toIso8601String(),
        'end_time': endTime?.toIso8601String(),
        'created_at': createdAt?.toIso8601String(),
        'updated_at': updatedAt?.toIso8601String(),
        'is_locked': isLocked,
        'cancel_reason': cancelReason,
        'receipt': receipt,
        'payment': payment,
      };

  SessionModel copyWith({
    String? sessionId,
    String? customerUid,
    String? customerName,
    String? storeId,
    String? status,
    double? subtotal,
    double? taxAmount,
    double? totalAmount,
    String? currency,
    List<SessionItemModel>? items,
    DateTime? startTime,
    DateTime? endTime,
    DateTime? createdAt,
    DateTime? updatedAt,
    bool? isLocked,
    String? cancelReason,
    Map<String, dynamic>? receipt,
    Map<String, dynamic>? payment,
  }) {
    return SessionModel(
      sessionId: sessionId ?? this.sessionId,
      customerUid: customerUid ?? this.customerUid,
      customerName: customerName ?? this.customerName,
      storeId: storeId ?? this.storeId,
      status: status ?? this.status,
      subtotal: subtotal ?? this.subtotal,
      taxAmount: taxAmount ?? this.taxAmount,
      totalAmount: totalAmount ?? this.totalAmount,
      currency: currency ?? this.currency,
      items: items ?? this.items,
      startTime: startTime ?? this.startTime,
      endTime: endTime ?? this.endTime,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      isLocked: isLocked ?? this.isLocked,
      cancelReason: cancelReason ?? this.cancelReason,
      receipt: receipt ?? this.receipt,
      payment: payment ?? this.payment,
    );
  }

  @override
  List<Object?> get props => [
        sessionId,
        customerUid,
        customerName,
        storeId,
        status,
        subtotal,
        taxAmount,
        totalAmount,
        currency,
        items,
        startTime,
        endTime,
        isLocked,
        cancelReason,
      ];
}
