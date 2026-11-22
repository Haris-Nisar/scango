import 'dart:async';
import '../models/user_model.dart';

/// Abstract Authentication Repository Contract
abstract class AuthRepository {
  Future<UserModel> loginWithEmailPassword({
    required String email,
    required String password,
  });

  Future<UserModel> registerWithEmailPassword({
    required String fullName,
    required String email,
    required String password,
    required String phone,
  });

  Future<void> sendPasswordResetEmail(String email);

  Future<void> logout();

  Future<UserModel?> getCurrentUser();
}

/// In-Memory & API-connected Authentication Repository Implementation
class DefaultAuthRepository implements AuthRepository {
  UserModel? _currentUser;
  final Map<String, _StoredUser> _usersDb = {};

  DefaultAuthRepository() {
    // Seed test customer account for offline/development testing
    _usersDb['test@example.com'] = _StoredUser(
      password: 'password123',
      user: const UserModel(
        uid: 'test_usr_salman_101',
        fullName: 'Salman Ahmad',
        email: 'test@example.com',
        phone: '03154630125',
        role: 'CUSTOMER',
      ),
    );
  }

  @override
  Future<UserModel> loginWithEmailPassword({
    required String email,
    required String password,
  }) async {
    await Future.delayed(const Duration(milliseconds: 300));
    final normalizedEmail = email.trim().toLowerCase();

    final stored = _usersDb[normalizedEmail];
    if (stored == null) {
      throw Exception('No account found with this email. Please sign up.');
    }
    if (stored.password != password) {
      throw Exception('Incorrect password. Please try again.');
    }

    _currentUser = stored.user;
    return _currentUser!;
  }

  @override
  Future<UserModel> registerWithEmailPassword({
    required String fullName,
    required String email,
    required String password,
    required String phone,
  }) async {
    await Future.delayed(const Duration(milliseconds: 300));
    final normalizedEmail = email.trim().toLowerCase();

    if (_usersDb.containsKey(normalizedEmail)) {
      throw Exception('An account with this email already exists.');
    }

    final newUser = UserModel(
      uid: 'usr_${DateTime.now().millisecondsSinceEpoch}',
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      role: 'CUSTOMER',
    );

    _usersDb[normalizedEmail] = _StoredUser(password: password, user: newUser);
    _currentUser = newUser;
    return newUser;
  }

  @override
  Future<void> sendPasswordResetEmail(String email) async {
    await Future.delayed(const Duration(milliseconds: 200));
    final normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.isEmpty || !normalizedEmail.contains('@')) {
      throw Exception('Please provide a valid email address.');
    }
    // Simulation: Password reset email sent
  }

  @override
  Future<void> logout() async {
    _currentUser = null;
  }

  @override
  Future<UserModel?> getCurrentUser() async {
    return _currentUser;
  }
}

class _StoredUser {
  final String password;
  final UserModel user;

  _StoredUser({required this.password, required this.user});
}
