import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'core/theme/app_theme.dart';
import 'core/constants/app_colors.dart';
import 'core/widgets/primary_button.dart';
import 'features/auth/data/repositories/auth_repository.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/bloc/auth_state.dart';
import 'features/auth/presentation/screens/login_screen.dart';
import 'features/catalog/data/repositories/product_repository.dart';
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
        title: 'Happy Mart',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        home: HappyMartSplashScreen(productRepository: productRepository),
        routes: {
          '/welcome': (_) => WelcomeScreen(productRepository: productRepository),
          '/login': (_) => const LoginScreen(),
          '/catalog': (_) => MainNavigationShell(productRepository: productRepository),
        },
      ),
    );
  }
}

/// Happy Mart Splash Screen matching brand identity (#1A3D63)
class HappyMartSplashScreen extends StatefulWidget {
  final ProductRepository? productRepository;

  const HappyMartSplashScreen({super.key, this.productRepository});

  @override
  State<HappyMartSplashScreen> createState() => _HappyMartSplashScreenState();
}

class _HappyMartSplashScreenState extends State<HappyMartSplashScreen> {
  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  Future<void> _startTimer() async {
    await Future.delayed(const Duration(milliseconds: 2200));
    if (!mounted) return;

    final authState = context.read<AuthBloc>().state;
    if (authState is AuthAuthenticated) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => MainNavigationShell(productRepository: widget.productRepository),
        ),
      );
    } else {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => const LoginScreen(),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Color(0xFF1A3D63),
        statusBarIconBrightness: Brightness.light,
        systemNavigationBarColor: Color(0xFF1A3D63),
        systemNavigationBarIconBrightness: Brightness.light,
      ),
      child: Scaffold(
        backgroundColor: const Color(0xFF1A3D63),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 110,
                height: 110,
                decoration: BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.2),
                      blurRadius: 20,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                padding: const EdgeInsets.all(16),
                child: ClipOval(
                  child: Image.asset(
                    'assets/images/app-icon-dark.jpeg',
                    fit: BoxFit.cover,
                  ),
                ),
              ),
              const SizedBox(height: 20),
              const Text(
                'Happy Mart',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 0.5,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Smart Self-Checkout Experience',
                style: TextStyle(
                  color: Colors.white70,
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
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
                width: 110,
                height: 110,
                decoration: BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.15),
                      blurRadius: 16,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                padding: const EdgeInsets.all(12),
                child: ClipOval(
                  child: Image.asset(
                    'assets/images/app-icon-dark.jpeg',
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
                'Happy Mart Smart Retail & Self-Checkout',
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
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}
