import 'package:equatable/equatable.dart';

/// User Profile Domain Model
/// Corresponds to Firestore `/users/{uid}` schema
class UserModel extends Equatable {
  final String uid;
  final String fullName;
  final String email;
  final String? phone;
  final String role;
  final bool isActive;
  final String? token;

  const UserModel({
    required this.uid,
    required this.fullName,
    required this.email,
    this.phone,
    this.role = 'CUSTOMER',
    this.isActive = true,
    this.token,
  });

  bool get isCustomer => role == 'CUSTOMER';
  bool get isCashier => role == 'CASHIER';
  bool get isGateGuard => role == 'GATE_GUARD';
  bool get isAdmin => role == 'ADMIN';

  static String _normalizeRole(String role) => role == 'STORE_MANAGER' ? 'ADMIN' : role;

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      uid: json['uid'] as String,
      fullName: (json['full_name'] ?? json['fullName'] ?? '') as String,
      email: (json['email'] ?? '') as String,
      phone: json['phone'] as String?,
      // Store Manager and Admin are one role; STORE_MANAGER is the legacy name.
      role: _normalizeRole((json['role'] ?? 'CUSTOMER') as String),
      isActive: (json['is_active'] ?? json['isActive'] ?? true) as bool,
      token: json['token'] as String?,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'uid': uid,
      'full_name': fullName,
      'email': email,
      'phone': phone,
      'role': role,
      'is_active': isActive,
      if (token != null) 'token': token,
    };
  }

  UserModel copyWith({
    String? uid,
    String? fullName,
    String? email,
    String? phone,
    String? role,
    bool? isActive,
    String? token,
  }) {
    return UserModel(
      uid: uid ?? this.uid,
      fullName: fullName ?? this.fullName,
      email: email ?? this.email,
      phone: phone ?? this.phone,
      role: role ?? this.role,
      isActive: isActive ?? this.isActive,
      token: token ?? this.token,
    );
  }

  @override
  List<Object?> get props => [uid, fullName, email, phone, role, isActive, token];
}
