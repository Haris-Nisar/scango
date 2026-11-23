import 'package:equatable/equatable.dart';

/// Domain model representing a Cash Payment OTP code and countdown state
/// Reference: docs/FEATURE_TICKETS.md SG-033/SG-034 & docs/TECHNICAL_ARCHITECTURE.md Section 14.3
class CashOtpModel extends Equatable {
  final String sessionId;
  final String otpCode;
  final DateTime expiresAt;
  final int expiresInSeconds;
  final double totalPayable;
  final String instructions;

  const CashOtpModel({
    required this.sessionId,
    required this.otpCode,
    required this.expiresAt,
    this.expiresInSeconds = 600,
    required this.totalPayable,
    required this.instructions,
  });

  bool get isExpired => DateTime.now().isAfter(expiresAt);

  int get remainingSeconds {
    final diff = expiresAt.difference(DateTime.now()).inSeconds;
    return diff > 0 ? diff : 0;
  }

  factory CashOtpModel.fromJson(Map<String, dynamic> json) {
    return CashOtpModel(
      sessionId: json['session_id'] as String? ?? '',
      otpCode: json['otp_code'] as String? ?? '0000',
      expiresAt: json['expires_at'] != null
          ? DateTime.tryParse(json['expires_at'].toString()) ??
              DateTime.now().add(const Duration(minutes: 10))
          : DateTime.now().add(const Duration(minutes: 10)),
      expiresInSeconds: (json['expires_in_seconds'] as num?)?.toInt() ?? 600,
      totalPayable: (json['total_payable'] as num?)?.toDouble() ?? 0.0,
      instructions: json['instructions'] as String? ??
          'Present this code and physical cash to any fast-track cashier counter.',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'session_id': sessionId,
      'otp_code': otpCode,
      'expires_at': expiresAt.toIso8601String(),
      'expires_in_seconds': expiresInSeconds,
      'total_payable': totalPayable,
      'instructions': instructions,
    };
  }

  CashOtpModel copyWith({
    String? sessionId,
    String? otpCode,
    DateTime? expiresAt,
    int? expiresInSeconds,
    double? totalPayable,
    String? instructions,
  }) {
    return CashOtpModel(
      sessionId: sessionId ?? this.sessionId,
      otpCode: otpCode ?? this.otpCode,
      expiresAt: expiresAt ?? this.expiresAt,
      expiresInSeconds: expiresInSeconds ?? this.expiresInSeconds,
      totalPayable: totalPayable ?? this.totalPayable,
      instructions: instructions ?? this.instructions,
    );
  }

  @override
  List<Object?> get props => [
        sessionId,
        otpCode,
        expiresAt,
        expiresInSeconds,
        totalPayable,
        instructions,
      ];
}
