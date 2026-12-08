import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'core/theme/app_theme.dart';
import 'core/constants/app_colors.dart';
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
            return const LoginScreen();
          },
        ),
        routes: {
          '/login': (_) => const LoginScreen(),
          '/catalog': (_) => MainNavigationShell(productRepository: productRepository),
        },
      ),
    );
  }
}
