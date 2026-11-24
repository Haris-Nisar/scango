/// Store Manager Executive Metrics Models
/// Reference: docs/TECHNICAL_ARCHITECTURE.md Section 13 & 20, docs/FRONTEND_SPEC.md Screen MGR-01
class ManagerMetricsModel {
  final String storeId;
  final String storeName;
  final DateTime timestamp;
  final ManagerKpis kpis;
  final PaymentDistribution paymentDistribution;
  final List<HourlyRevenuePoint> hourlyRevenueCurve;
  final List<CashierPerformanceMetric> cashierPerformance;
  final List<StaffRosterMember> staffRoster;
  final List<SecurityAlertItem> recentSecurityAlerts;

  const ManagerMetricsModel({
    required this.storeId,
    required this.storeName,
    required this.timestamp,
    required this.kpis,
    required this.paymentDistribution,
    required this.hourlyRevenueCurve,
    required this.cashierPerformance,
    required this.staffRoster,
    required this.recentSecurityAlerts,
  });

  factory ManagerMetricsModel.fromJson(Map<String, dynamic> json) {
    return ManagerMetricsModel(
      storeId: json['store_id']?.toString() ?? 'STORE-ISB-01',
      storeName: json['store_name']?.toString() ?? 'Happy Mart - F-6 Super Market Islamabad',
      timestamp: json['timestamp'] != null
          ? DateTime.tryParse(json['timestamp'].toString()) ?? DateTime.now()
          : DateTime.now(),
      kpis: ManagerKpis.fromJson(
        json['kpis'] is Map<String, dynamic> ? json['kpis'] as Map<String, dynamic> : {},
      ),
      paymentDistribution: PaymentDistribution.fromJson(
        json['payment_distribution'] is Map<String, dynamic>
            ? json['payment_distribution'] as Map<String, dynamic>
            : {},
      ),
      hourlyRevenueCurve: (json['hourly_revenue_curve'] as List<dynamic>? ?? [])
          .map((e) => HourlyRevenuePoint.fromJson(e as Map<String, dynamic>))
          .toList(),
      cashierPerformance: (json['cashier_performance'] as List<dynamic>? ?? [])
          .map((e) => CashierPerformanceMetric.fromJson(e as Map<String, dynamic>))
          .toList(),
      staffRoster: (json['staff_roster'] as List<dynamic>? ?? [])
          .map((e) => StaffRosterMember.fromJson(e as Map<String, dynamic>))
          .toList(),
      recentSecurityAlerts: (json['recent_security_alerts'] as List<dynamic>? ?? [])
          .map((e) => SecurityAlertItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }

  Map<String, dynamic> toJson() => {
    'store_id': storeId,
    'store_name': storeName,
    'timestamp': timestamp.toIso8601String(),
    'kpis': kpis.toJson(),
    'payment_distribution': paymentDistribution.toJson(),
    'hourly_revenue_curve': hourlyRevenueCurve.map((e) => e.toJson()).toList(),
    'cashier_performance': cashierPerformance.map((e) => e.toJson()).toList(),
    'staff_roster': staffRoster.map((e) => e.toJson()).toList(),
    'recent_security_alerts': recentSecurityAlerts.map((e) => e.toJson()).toList(),
  };
}

class ManagerKpis {
  final int activeShoppers;
  final int completedToday;
  final double totalRevenueToday;
  final double averageBasketSize;
  final double averageTransactionValue;
  final int fraudAlertsCount;
  final int averageExitTimeSeconds;

  const ManagerKpis({
    required this.activeShoppers,
    required this.completedToday,
    required this.totalRevenueToday,
    required this.averageBasketSize,
    required this.averageTransactionValue,
    required this.fraudAlertsCount,
    required this.averageExitTimeSeconds,
  });

  factory ManagerKpis.fromJson(Map<String, dynamic> json) {
    return ManagerKpis(
      activeShoppers: (json['active_shoppers'] as num?)?.toInt() ?? 0,
      completedToday: (json['completed_today'] as num?)?.toInt() ?? 0,
      totalRevenueToday: (json['total_revenue_today'] as num?)?.toDouble() ?? 0.0,
      averageBasketSize: (json['average_basket_size'] as num?)?.toDouble() ?? 0.0,
      averageTransactionValue: (json['average_transaction_value'] as num?)?.toDouble() ?? 0.0,
      fraudAlertsCount: (json['fraud_alerts_count'] as num?)?.toInt() ?? 0,
      averageExitTimeSeconds: (json['average_exit_time_seconds'] as num?)?.toInt() ?? 40,
    );
  }

  Map<String, dynamic> toJson() => {
    'active_shoppers': activeShoppers,
    'completed_today': completedToday,
    'total_revenue_today': totalRevenueToday,
    'average_basket_size': averageBasketSize,
    'average_transaction_value': averageTransactionValue,
    'fraud_alerts_count': fraudAlertsCount,
    'average_exit_time_seconds': averageExitTimeSeconds,
  };
}

class PaymentMethodMetric {
  final int count;
  final double amount;

  const PaymentMethodMetric({
    required this.count,
    required this.amount,
  });

  factory PaymentMethodMetric.fromJson(Map<String, dynamic> json) {
    return PaymentMethodMetric(
      count: (json['count'] as num?)?.toInt() ?? 0,
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
    );
  }

  Map<String, dynamic> toJson() => {
    'count': count,
    'amount': amount,
  };
}

class PaymentDistribution {
  final PaymentMethodMetric jazzcash;
  final PaymentMethodMetric easypaisa;
  final PaymentMethodMetric cash;
  final PaymentMethodMetric card;
  final PaymentMethodMetric other;

  const PaymentDistribution({
    required this.jazzcash,
    required this.easypaisa,
    required this.cash,
    required this.card,
    required this.other,
  });

  factory PaymentDistribution.fromJson(Map<String, dynamic> json) {
    return PaymentDistribution(
      jazzcash: PaymentMethodMetric.fromJson(
        json['jazzcash'] is Map<String, dynamic> ? json['jazzcash'] as Map<String, dynamic> : {},
      ),
      easypaisa: PaymentMethodMetric.fromJson(
        json['easypaisa'] is Map<String, dynamic> ? json['easypaisa'] as Map<String, dynamic> : {},
      ),
      cash: PaymentMethodMetric.fromJson(
        json['cash'] is Map<String, dynamic> ? json['cash'] as Map<String, dynamic> : {},
      ),
      card: PaymentMethodMetric.fromJson(
        json['card'] is Map<String, dynamic> ? json['card'] as Map<String, dynamic> : {},
      ),
      other: PaymentMethodMetric.fromJson(
        json['other'] is Map<String, dynamic> ? json['other'] as Map<String, dynamic> : {},
      ),
    );
  }

  double get totalSettled =>
      jazzcash.amount + easypaisa.amount + cash.amount + card.amount + other.amount;

  int get totalTransactions =>
      jazzcash.count + easypaisa.count + cash.count + card.count + other.count;

  Map<String, dynamic> toJson() => {
    'jazzcash': jazzcash.toJson(),
    'easypaisa': easypaisa.toJson(),
    'cash': cash.toJson(),
    'card': card.toJson(),
    'other': other.toJson(),
  };
}

class HourlyRevenuePoint {
  final String hour;
  final double revenue;

  const HourlyRevenuePoint({
    required this.hour,
    required this.revenue,
  });

  factory HourlyRevenuePoint.fromJson(Map<String, dynamic> json) {
    return HourlyRevenuePoint(
      hour: json['hour']?.toString() ?? '09:00',
      revenue: (json['revenue'] as num?)?.toDouble() ?? 0.0,
    );
  }

  Map<String, dynamic> toJson() => {
    'hour': hour,
    'revenue': revenue,
  };
}

class CashierPerformanceMetric {
  final String cashierUid;
  final String cashierName;
  final int transactionsCount;
  final double cashCollected;

  const CashierPerformanceMetric({
    required this.cashierUid,
    required this.cashierName,
    required this.transactionsCount,
    required this.cashCollected,
  });

  factory CashierPerformanceMetric.fromJson(Map<String, dynamic> json) {
    return CashierPerformanceMetric(
      cashierUid: json['cashier_uid']?.toString() ?? '',
      cashierName: json['cashier_name']?.toString() ?? 'Cashier Station',
      transactionsCount: (json['transactions_count'] as num?)?.toInt() ?? 0,
      cashCollected: (json['cash_collected'] as num?)?.toDouble() ?? 0.0,
    );
  }

  Map<String, dynamic> toJson() => {
    'cashier_uid': cashierUid,
    'cashier_name': cashierName,
    'transactions_count': transactionsCount,
    'cash_collected': cashCollected,
  };
}

class StaffRosterMember {
  final String uid;
  final String name;
  final String? email;
  final String role;
  final String status;

  const StaffRosterMember({
    required this.uid,
    required this.name,
    this.email,
    required this.role,
    required this.status,
  });

  factory StaffRosterMember.fromJson(Map<String, dynamic> json) {
    return StaffRosterMember(
      uid: json['uid']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Staff Member',
      email: json['email']?.toString(),
      role: json['role']?.toString() ?? 'STAFF',
      status: json['status']?.toString() ?? 'ON_DUTY',
    );
  }

  Map<String, dynamic> toJson() => {
    'uid': uid,
    'name': name,
    'email': email,
    'role': role,
    'status': status,
  };
}

class SecurityAlertItem {
  final String? eventType;
  final String? action;
  final String? sessionId;
  final String? description;
  final DateTime timestamp;

  const SecurityAlertItem({
    this.eventType,
    this.action,
    this.sessionId,
    this.description,
    required this.timestamp,
  });

  factory SecurityAlertItem.fromJson(Map<String, dynamic> json) {
    return SecurityAlertItem(
      eventType: json['event_type']?.toString(),
      action: json['action']?.toString(),
      sessionId: json['session_id']?.toString(),
      description: json['description']?.toString(),
      timestamp: json['timestamp'] != null
          ? DateTime.tryParse(json['timestamp'].toString()) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() => {
    'event_type': eventType,
    'action': action,
    'session_id': sessionId,
    'description': description,
    'timestamp': timestamp.toIso8601String(),
  };
}
