import 'package:equatable/equatable.dart';

abstract class AuthEvent extends Equatable {
  const AuthEvent();

  @override
  List<Object?> get props => [];
}

/// Check Current Session / User Persistence
class AuthCheckRequested extends AuthEvent {
  const AuthCheckRequested();
}

/// Customer Login Attempt
class AuthLoginRequested extends AuthEvent {
  final String email;
  final String password;
  final bool rememberMe;

  const AuthLoginRequested({
    required this.email,
    required this.password,
    this.rememberMe = false,
  });

  @override
  List<Object?> get props => [email, password, rememberMe];
}

/// Customer Registration Attempt
class AuthRegisterRequested extends AuthEvent {
  final String fullName;
  final String email;
  final String password;
  final String phone;

  const AuthRegisterRequested({
    required this.fullName,
    required this.email,
    required this.password,
    required this.phone,
  });

  @override
  List<Object?> get props => [fullName, email, password, phone];
}

/// Forgot Password Reset Request
class AuthForgotPasswordRequested extends AuthEvent {
  final String email;

  const AuthForgotPasswordRequested({required this.email});

  @override
  List<Object?> get props => [email];
}

/// Google One-Tap Social Sign-In Request
class AuthGoogleSignInRequested extends AuthEvent {
  const AuthGoogleSignInRequested();
}

/// Logout Request
class AuthLogoutRequested extends AuthEvent {
  const AuthLogoutRequested();
}
