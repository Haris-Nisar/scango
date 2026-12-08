import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'core/theme/app_theme.dart';
import 'core/constants/app_colors.dart';
import 'core/widgets/primary_button.dart';
import 'features/auth/data/models/user_model.dart';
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
  final UserModel? initialUser;

  const ScanGoApp({
    super.key,
    this.authRepository,
    this.productRepository,
    this.initialUser,
  });

  @override
  Widget build(BuildContext context) {
    final repository = authRepository ?? DefaultAuthRepository();

    return MultiBlocProvider(
      providers: [
        BlocProvider<AuthBloc>(
          create: (_) => AuthBloc(
            authRepository: repository,
            initialUser: initialUser,
          )..add(const AuthCheckRequested()),
        ),
      ],
      child: MaterialApp(
        title: 'Happy Mart',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        home: BlocBuilder<AuthBloc, AuthState>(
          builder: (context, state) {
            if (state is AuthAuthenticated) {
              return MainNavigationShell(productRepository: productRepository);
            }
            if (state is AuthLoading || (state is AuthInitial && initialUser == null)) {
              return const Scaffold(
                backgroundColor: AppColors.primaryNavy,
                body: Center(
                  child: CircularProgressIndicator(
                    color: AppColors.textWhite,
                  ),
                ),
              );
            }
            return WelcomeScreen(productRepository: productRepository);
          },
        ),
        routes: {
          '/welcome': (_) => WelcomeScreen(productRepository: productRepository),
          '/login': (_) => const LoginScreen(),
          '/catalog': (_) => MainNavigationShell(productRepository: productRepository),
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
              // Happy Mart White Brand Logo
              Image.asset(
                'assets/images/happy_mart_white_logo.png',
                width: 220,
                fit: BoxFit.contain,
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
