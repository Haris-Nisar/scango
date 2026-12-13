import 'dart:async';
import 'support/fake_auth_repository.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/core/theme/app_theme.dart';
import 'package:scango/features/auth/data/repositories/auth_repository.dart';
import 'package:scango/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:scango/features/auth/presentation/screens/login_screen.dart';
import 'package:scango/features/auth/presentation/screens/register_screen.dart';
import 'package:scango/features/auth/presentation/screens/forgot_password_screen.dart';

Widget createTestWidget(Widget child, {AuthRepository? repository}) {
  final repo = repository ?? FakeAuthRepository();
  return MultiBlocProvider(
    providers: [
      BlocProvider<AuthBloc>(
        create: (_) => AuthBloc(authRepository: repo),
      ),
    ],
    child: MaterialApp(
      theme: AppTheme.lightTheme,
      home: child,
    ),
  );
}

void main() {
  group('Auth Screens Widget Tests', () {
    testWidgets('LoginScreen renders all input fields, buttons, and links', (tester) async {
      await tester.pumpWidget(createTestWidget(const LoginScreen()));

      expect(find.text('Sign In'), findsOneWidget);
      expect(find.text('Email:'), findsOneWidget);
      expect(find.text('Password:'), findsOneWidget);
      expect(find.text('Remember Me'), findsOneWidget);
      expect(find.text('Forgot Password?'), findsOneWidget);
      expect(find.text('Login'), findsOneWidget);
      expect(find.text('Continue with Google'), findsOneWidget);
      expect(find.text('SignUp'), findsOneWidget);
    });

    testWidgets('LoginScreen displays validation error when submitting empty fields', (tester) async {
      await tester.pumpWidget(createTestWidget(const LoginScreen()));

      // Tap Sign In button without entering fields
      await tester.ensureVisible(find.text('Login'));
      await tester.tap(find.text('Login'));
      await tester.pumpAndSettle();

      expect(find.text('Please enter your email'), findsOneWidget);
      expect(find.text('Please enter your password'), findsOneWidget);
    });

    testWidgets('LoginScreen tapping Google Sign In triggers authentication flow', (tester) async {
      await tester.pumpWidget(createTestWidget(const LoginScreen()));

      final googleBtn = find.text('Continue with Google');
      expect(googleBtn, findsOneWidget);

      await tester.ensureVisible(googleBtn);
      await tester.tap(googleBtn);
      await tester.pumpAndSettle();

      expect(find.textContaining('Welcome back, Salman'), findsOneWidget);
    });

    testWidgets('RegisterScreen renders all fields and validates required fields', (tester) async {
      await tester.pumpWidget(createTestWidget(const RegisterScreen()));

      expect(find.text('Sign Up'), findsNWidgets(2));
      for (final label in ['Full Name:', 'Email:', 'Password:', 'Confirm Password:']) {
        expect(find.text(label), findsOneWidget);
      }
      final submit = find.text('Sign Up').last;
      await tester.ensureVisible(submit);
      await tester.tap(submit);
      await tester.pump();
      expect(find.text('Please enter your full name'), findsOneWidget);
    });

    testWidgets('ForgotPasswordScreen renders instructions and input', (tester) async {
      await tester.pumpWidget(createTestWidget(const ForgotPasswordScreen()));

      expect(find.text('Forgot Password?'), findsOneWidget);
      expect(find.text('Email:'), findsOneWidget);
      await tester.tap(find.text('Send code'));
      await tester.pump();
      expect(find.text('Please enter a valid email address'), findsOneWidget);
    });

    testWidgets('Recovery waits for Firebase, permits retry and resends to the submitted email', (tester) async {
      final repo = _RecoveryRepository();
      await tester.pumpWidget(createTestWidget(const LoginScreen(), repository: repo));
      await tester.tap(find.text('Forgot Password?'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextFormField), 'customer@example.com');
      await tester.tap(find.text('Send code'));
      await tester.pump();
      expect(find.text('Verify your email'), findsNothing);
      repo.pending.completeError(Exception('Check your connection'));
      await tester.pumpAndSettle();
      expect(find.text('Check your connection'), findsOneWidget);
      expect(find.text('Verify your email'), findsNothing);

      await tester.tap(find.text('Send code'));
      await tester.pump();
      repo.pending.complete();
      await tester.pumpAndSettle();
      expect(find.text('Verify your email'), findsOneWidget);
      await tester.tap(find.text('Resend code'));
      await tester.pump();
      repo.pending.complete();
      await tester.pumpAndSettle();
      expect(repo.requests, List.filled(3, 'customer@example.com'));
      await tester.enterText(find.byType(TextFormField), '123456');
      await tester.tap(find.text('Verify code'));
      await tester.pumpAndSettle();
      expect(find.text('Choose a new password'), findsOneWidget);
      await tester.enterText(find.byType(TextFormField).first, 'changed-test-pass');
      await tester.enterText(find.byType(TextFormField).last, 'mismatch');
      await tester.tap(find.text('Update password'));
      await tester.pumpAndSettle();
      expect(find.text('Passwords do not match.'), findsOneWidget);
      await tester.enterText(find.byType(TextFormField).last, 'changed-test-pass');
      await tester.tap(find.text('Update password'));
      await tester.pump();
      expect(find.text('Password updated'), findsNothing);
      repo.confirmed.complete();
      await tester.pumpAndSettle();
      expect(find.text('Password updated'), findsOneWidget);
      await tester.tap(find.text('Back to Sign In'));
      await tester.pumpAndSettle();
      expect(find.text('Login'), findsOneWidget);
    });
  });
}

class _RecoveryRepository extends FakeAuthRepository {
  final confirmed = Completer<void>();

  @override
  Future<void> confirmPasswordReset(String email, String token, String password) {
    expect(email, 'customer@example.com');
    expect(token, 'test-token');
    expect(password, 'changed-test-pass');
    return confirmed.future;
  }

  final requests = <String>[];
  late Completer<void> pending;

  @override
  Future<void> requestResetCode(String email) {
    requests.add(email);
    pending = Completer<void>();
    return pending.future;
  }
}
