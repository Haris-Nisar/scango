import 'package:scango/features/auth/data/models/user_model.dart';
import 'package:scango/features/auth/data/repositories/auth_repository.dart';

class FakeAuthRepository implements AuthRepository {
  UserModel? user;

  @override
  Future<UserModel?> getCurrentUser() async => user;

  @override
  Future<UserModel> loginWithEmailPassword({
    required String email,
    required String password,
    bool rememberMe = true,
  }) async {
    if (password != 'password123') throw Exception('Incorrect password');
    return user = UserModel(uid: 'customer', fullName: 'Customer', email: email);
  }

  @override
  Future<UserModel> registerWithEmailPassword({required String fullName, required String email,
      required String password, required String phone}) async =>
      user = UserModel(uid: 'customer', fullName: fullName, email: email, phone: phone);

  @override
  Future<UserModel> signInWithGoogle() async =>
      user = const UserModel(uid: 'google', fullName: 'Salman', email: 'salman.google@gmail.com');

  @override
  Future<void> logout() async { user = null; }

  @override
  Future<void> requestResetCode(String email) async {}
  @override
  Future<String> verifyResetCode(String email, String otp) async => 'test-token';

  @override
  Future<void> confirmPasswordReset(String email, String token, String password) async {}
}
