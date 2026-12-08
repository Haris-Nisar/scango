import 'support/fake_auth_repository.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:scango/features/auth/presentation/bloc/auth_event.dart';
import 'package:scango/features/auth/presentation/bloc/auth_state.dart';

void main() {
  group('AuthBloc Unit Tests', () {
    late FakeAuthRepository repository;
    late AuthBloc authBloc;

    setUp(() {
      repository = FakeAuthRepository();
      authBloc = AuthBloc(authRepository: repository);
    });

    tearDown(() {
      authBloc.close();
    });

    test('Initial state is AuthInitial', () {
      expect(authBloc.state, equals(const AuthInitial()));
    });

    test('Login with valid seeded credentials emits [AuthLoading, AuthAuthenticated]', () async {
      final expectedStates = [
        const AuthLoading(),
        isA<AuthAuthenticated>().having((s) => s.user.email, 'email', 'test@example.com'),
      ];

      final observed = expectLater(authBloc.stream, emitsInOrder(expectedStates));

      authBloc.add(
        const AuthLoginRequested(
          email: 'test@example.com',
          password: 'password123',
        ),
      );
      await observed;
    });

    test('Login with invalid password emits [AuthLoading, AuthFailure]', () async {
      final expectedStates = [
        const AuthLoading(),
        isA<AuthFailure>().having((s) => s.errorMessage, 'message', contains('Incorrect password')),
      ];

      final observed = expectLater(authBloc.stream, emitsInOrder(expectedStates));

      authBloc.add(
        const AuthLoginRequested(
          email: 'test@example.com',
          password: 'wrong_password',
        ),
      );
      await observed;
    });

    test('Register new customer emits [AuthLoading, AuthAuthenticated]', () async {
      final expectedStates = [
        const AuthLoading(),
        isA<AuthAuthenticated>()
            .having((s) => s.user.email, 'email', 'newuser@scango.pk')
            .having((s) => s.user.fullName, 'fullName', 'Waleed Qasim')
            .having((s) => s.user.role, 'role', 'CUSTOMER'),
      ];

      final observed = expectLater(authBloc.stream, emitsInOrder(expectedStates));

      authBloc.add(
        const AuthRegisterRequested(
          fullName: 'Waleed Qasim',
          email: 'newuser@scango.pk',
          phone: '03001234567',
          password: 'password123',
        ),
      );
      await observed;
    });

    test('Forgot password request emits [AuthLoading, AuthPasswordResetSent]', () async {
      final expectedStates = [
        const AuthLoading(),
        const AuthPasswordResetSent('salman@example.com'),
      ];

      final observed = expectLater(authBloc.stream, emitsInOrder(expectedStates));

      authBloc.add(
        const AuthForgotPasswordRequested(
          email: 'salman@example.com',
        ),
      );
      await observed;
    });

    test('Google Sign-In emits [AuthLoading, AuthAuthenticated]', () async {
      final expectedStates = [
        const AuthLoading(),
        isA<AuthAuthenticated>()
            .having((s) => s.user.email, 'email', 'salman.google@gmail.com')
            .having((s) => s.user.role, 'role', 'CUSTOMER'),
      ];

      final observed = expectLater(authBloc.stream, emitsInOrder(expectedStates));

      authBloc.add(const AuthGoogleSignInRequested());
      await observed;
    });

    test('Logout emits [AuthLoading, AuthUnauthenticated]', () async {
      final expectedStates = [
        const AuthLoading(),
        const AuthUnauthenticated(),
      ];

      final observed = expectLater(authBloc.stream, emitsInOrder(expectedStates));

      authBloc.add(const AuthLogoutRequested());
      await observed;
    });
  });
}
