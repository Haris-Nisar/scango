import 'package:equatable/equatable.dart';

/// Single session in Gate Guard real-time activity feed
/// Reference: docs/FRONTEND_SPEC.md Screen GUARD-01
class GuardFeedSession extends Equatable {
  final String sessionId;
  final String customerName;
  final String status; // 'PAID', 'PENDING_PAYMENT', 'EXIT_CLEARED'
  final String paymentMethod; // 'JAZZCASH', 'EASYPAISA', 'CASH', 'DEBIT_CARD'
  final int itemCount;
  final double totalAmount;
  final DateTime timestamp;

  const GuardFeedSession({
    required this.sessionId,
    required this.customerName,
    required this.status,
    this.paymentMethod = 'JAZZCASH',
    this.itemCount = 1,
    required this.totalAmount,
    required this.timestamp,
  });

  String get displayId {
    if (sessionId.startsWith('SE-') && sessionId.endsWith('-AU')) {
      final middle = sessionId.replaceAll('SE-', '').replaceAll('-AU', '');
      return '$middle-SE';
    }
    return sessionId;
  }

  factory GuardFeedSession.fromJson(Map<String, dynamic> json) {
    return GuardFeedSession(
      sessionId: json['session_id'] as String? ?? '',
      customerName: json['customer_name'] as String? ?? 'Valued Customer',
      status: json['status'] as String? ?? 'PENDING_PAYMENT',
      paymentMethod: json['payment_method'] as String? ?? 'CASH',
      itemCount: json['item_count'] as int? ?? (json['items'] as List?)?.length ?? 1,
      totalAmount: (json['total_amount'] as num?)?.toDouble() ?? 0.0,
      timestamp: json['timestamp'] != null
          ? DateTime.tryParse(json['timestamp'] as String) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() => {
        'session_id': sessionId,
        'customer_name': customerName,
        'status': status,
        'payment_method': paymentMethod,
        'item_count': itemCount,
        'total_amount': totalAmount,
        'timestamp': timestamp.toIso8601String(),
      };

  GuardFeedSession copyWith({
    String? sessionId,
    String? customerName,
    String? status,
    String? paymentMethod,
    int? itemCount,
    double? totalAmount,
    DateTime? timestamp,
  }) {
    return GuardFeedSession(
      sessionId: sessionId ?? this.sessionId,
      customerName: customerName ?? this.customerName,
      status: status ?? this.status,
      paymentMethod: paymentMethod ?? this.paymentMethod,
      itemCount: itemCount ?? this.itemCount,
      totalAmount: totalAmount ?? this.totalAmount,
      timestamp: timestamp ?? this.timestamp,
    );
  }

  @override
  List<Object?> get props => [
        sessionId,
        customerName,
        status,
        paymentMethod,
        itemCount,
        totalAmount,
        timestamp,
      ];
}
