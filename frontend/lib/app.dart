import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'core/theme/app_theme.dart';
import 'core/constants/app_colors.dart';
import 'core/widgets/primary_button.dart';
import 'features/auth/data/repositories/auth_repository.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/screens/login_screen.dart';
import 'features/auth/presentation/screens/staff_portal_dialog.dart';
import 'features/cashier/presentation/screens/cashier_home_screen.dart';
import 'features/catalog/data/repositories/product_repository.dart';
import 'features/guard/presentation/screens/guard_dashboard_screen.dart';
import 'features/manager/presentation/screens/manager_dashboard_screen.dart';
import 'features/navigation/presentation/screens/main_navigation_shell.dart';

/// Global Application Root
class ScanGoApp extends StatelessWidget {
  final AuthRepository? authRepository;
  final ProductRepository? productRepository;

  const ScanGoApp({
    super.key,
    this.authRepository,
    this.productRepository,
  });

  @override
  Widget build(BuildContext context) {
    final repository = authRepository ?? DefaultAuthRepository();

    return MultiBlocProvider(
      providers: [
        BlocProvider<AuthBloc>(
          create: (_) => AuthBloc(authRepository: repository)..add(const AuthCheckRequested()),
        ),
      ],
      child: MaterialApp(
        title: 'Scan&Go',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        initialRoute: '/',
        routes: {
          '/': (_) => WelcomeScreen(productRepository: productRepository),
          '/login': (_) => const LoginScreen(),
          '/catalog': (_) => MainNavigationShell(productRepository: productRepository),
          '/cashier': (_) => const CashierHomeScreen(),
          '/guard': (_) => const GuardDashboardScreen(),
          '/manager': (_) => const ManagerDashboardScreen(),
        },
      ),
    );
  }
}

/// Initial Design System Preview / Welcome Screen
/// Verifies theme application and design tokens
class WelcomeScreen extends StatelessWidget {
  final ProductRepository? productRepository;

  const WelcomeScreen({
    super.key,
    this.productRepository,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.primaryNavy,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Spacer(),
              // Store Logo Container
              Container(
                width: 100,
                height: 100,
                decoration: BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.2),
                      blurRadius: 16,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: ClipOval(
                  child: Image.asset(
                    'assets/images/app-icon.png',
                    width: 100,
                    height: 100,
                    fit: BoxFit.cover,
                  ),
                ),
              ),
              const SizedBox(height: 24),
              const Text(
                'HAPPY MART',
                style: TextStyle(
                  color: AppColors.textWhite,
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.5,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Scan&Go Retail Automation',
                style: TextStyle(
                  color: AppColors.textWhite.withValues(alpha: 0.8),
                  fontSize: 16,
                  fontWeight: FontWeight.w400,
                ),
              ),
              const Spacer(),
              PrimaryButton(
                label: 'Get Started',
                backgroundColor: AppColors.textWhite,
                textColor: AppColors.primaryNavy,
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => const LoginScreen(),
                    ),
                  );
                },
              ),
              const SizedBox(height: 12),
              PrimaryButton(
                label: 'Browse Store Catalog',
                isOutlined: true,
                backgroundColor: AppColors.textWhite,
                textColor: AppColors.textWhite,
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => MainNavigationShell(productRepository: productRepository),
                    ),
                  );
                },
              ),
              const SizedBox(height: 12),
              PrimaryButton(
                label: 'Staff Portal',
                isOutlined: true,
                backgroundColor: AppColors.textWhite,
                textColor: AppColors.textWhite,
                onPressed: () {
                  showDialog(
                    context: context,
                    builder: (_) => const StaffPortalDialog(),
                  );
                },
              ),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}
