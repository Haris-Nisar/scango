import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/core/theme/app_theme.dart';
import 'package:scango/features/auth/data/repositories/auth_repository.dart';
import 'package:scango/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:scango/features/auth/presentation/screens/login_screen.dart';
import 'package:scango/features/auth/presentation/screens/register_screen.dart';
import 'package:scango/features/auth/presentation/screens/forgot_password_screen.dart';

Widget createTestWidget(Widget child, {AuthRepository? repository}) {
  final repo = repository ?? DefaultAuthRepository();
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

      expect(find.text('Welcome Back'), findsOneWidget);
      expect(find.text('Email Address'), findsOneWidget);
      expect(find.text('Password'), findsOneWidget);
      expect(find.text('Remember me'), findsOneWidget);
      expect(find.text('Forgot Password?'), findsOneWidget);
      expect(find.text('Sign In'), findsOneWidget);
      expect(find.text('Sign in with Google'), findsOneWidget);
      expect(find.text('Sign Up'), findsOneWidget);
    });

    testWidgets('LoginScreen displays validation error when submitting empty fields', (tester) async {
      await tester.pumpWidget(createTestWidget(const LoginScreen()));

      // Tap Sign In button without entering fields
      await tester.tap(find.text('Sign In'));
      await tester.pumpAndSettle();

      expect(find.text('Please enter your email'), findsOneWidget);
      expect(find.text('Please enter your password'), findsOneWidget);
    });

    testWidgets('LoginScreen tapping Google Sign In triggers authentication flow', (tester) async {
      await tester.pumpWidget(createTestWidget(const LoginScreen()));

      final googleBtn = find.text('Sign in with Google');
      expect(googleBtn, findsOneWidget);

      await tester.ensureVisible(googleBtn);
      await tester.tap(googleBtn);
      await tester.pumpAndSettle();

      expect(find.text('Welcome back, Salman Ahmad (Google)!'), findsOneWidget);
    });

    testWidgets('RegisterScreen renders all fields and validates terms acceptance', (tester) async {
      await tester.pumpWidget(createTestWidget(const RegisterScreen()));

      expect(find.text('Create Account'), findsNWidgets(2)); // Title & button
      expect(find.text('Full Name'), findsOneWidget);
      expect(find.text('Email Address'), findsOneWidget);
      expect(find.text('Mobile Number'), findsOneWidget);
      expect(find.text('Password'), findsOneWidget);
      expect(find.text('Confirm Password'), findsOneWidget);
      expect(find.text('I agree to the Terms of Service & Privacy Policy'), findsOneWidget);

      // Tap button without checking terms
      final createAccountBtn = find.widgetWithText(ElevatedButton, 'Create Account');
      await tester.ensureVisible(createAccountBtn);
      await tester.tap(createAccountBtn);
      await tester.pump();

      expect(find.text('Please accept the Terms & Conditions to proceed'), findsOneWidget);
    });

    testWidgets('ForgotPasswordScreen renders instructions and input', (tester) async {
      await tester.pumpWidget(createTestWidget(const ForgotPasswordScreen()));

      expect(find.text('Reset Password'), findsOneWidget);
      expect(find.text('Email Address'), findsOneWidget);
      expect(find.text('Send Reset Link'), findsOneWidget);
      expect(find.text('Sign In'), findsOneWidget);

      // Validate empty email submission
      await tester.tap(find.text('Send Reset Link'));
      await tester.pumpAndSettle();

      expect(find.text('Please enter your email'), findsOneWidget);
    });
  });
}
