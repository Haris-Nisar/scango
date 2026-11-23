import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../catalog/data/repositories/product_repository.dart';
import '../../../catalog/presentation/screens/home_screen.dart';
import '../widgets/custom_bottom_nav_bar.dart';
import 'tab_screens.dart';
import '../../../profile/presentation/screens/profile_screen.dart';
import '../../../session/data/models/session_model.dart';
import '../../../session/data/repositories/session_repository.dart';
import '../../../session/presentation/bloc/session_bloc.dart';
import '../../../session/presentation/bloc/session_event.dart';
import '../../../session/presentation/bloc/session_state.dart';
import '../../../session/presentation/screens/session_screen.dart';

/// Customer Main Navigation Shell (EPIC-05 / SG-016 & EPIC-06 / SG-020)
/// Houses the 5-destination bottom navigation architecture with prominent center FAB.
class MainNavigationShell extends StatefulWidget {
  final int initialIndex;
  final ProductRepository? productRepository;
  final SessionRepository? sessionRepository;
  final SessionBloc? sessionBloc;
  final VoidCallback? onStartSessionTap;
  final int cartBadgeCount;
  final int unreadMessagesCount;

  const MainNavigationShell({
    super.key,
    this.initialIndex = 0,
    this.productRepository,
    this.sessionRepository,
    this.sessionBloc,
    this.onStartSessionTap,
    this.cartBadgeCount = 0,
    this.unreadMessagesCount = 2,
  });

  @override
  State<MainNavigationShell> createState() => _MainNavigationShellState();
}

class _MainNavigationShellState extends State<MainNavigationShell> {
  late int _currentIndex;
  late final SessionBloc _sessionBloc;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialIndex;
    _sessionBloc = widget.sessionBloc ??
        SessionBloc(
          sessionRepository: widget.sessionRepository ?? DefaultSessionRepository(),
        );
    _sessionBloc.add(const SessionCheckActiveRequested());
  }

  @override
  void dispose() {
    if (widget.sessionBloc == null) {
      _sessionBloc.close();
    }
    super.dispose();
  }

  void _onTabSelected(int index) {
    setState(() {
      _currentIndex = index;
    });
  }

  void _handleCenterAction() {
    if (widget.onStartSessionTap != null) {
      widget.onStartSessionTap!();
      return;
    }

    final currentState = _sessionBloc.state;
    if (currentState is SessionActive) {
      _navigateToSessionScreen(context, currentState.session);
    } else {
      _showStartSessionModal(context);
    }
  }

  void _navigateToSessionScreen(BuildContext context, SessionModel session) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => BlocProvider.value(
          value: _sessionBloc,
          child: SessionScreen(initialSession: session),
        ),
      ),
    );
  }

  void _showStartSessionModal(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _SessionStartModalSheet(
        onConfirm: () async {
          Navigator.pop(ctx);
          _sessionBloc.add(const SessionStartRequested());

          final nextState = await _sessionBloc.stream.firstWhere(
            (s) => s is SessionActive || s is SessionError,
          );

          if (nextState is SessionActive && context.mounted) {
            _navigateToSessionScreen(context, nextState.session);
          } else if (nextState is SessionError && context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(nextState.message),
                backgroundColor: AppColors.alertRed,
                behavior: SnackBarBehavior.floating,
              ),
            );
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    // Destinations list (indexed 0 to 4)
    final pages = [
      // 0: Home Store Catalog
      HomeScreen(
        productRepository: widget.productRepository,
        onStartScanTap: _handleCenterAction,
      ),
      // 1: Messages & Notifications
      const MessagesTabScreen(),
      // 2: Placeholder for center slot (kept for indexing safety)
      const SizedBox.shrink(),
      // 3: Active Cart Basket
      CartTabScreen(
        onStartSessionTap: _handleCenterAction,
      ),
      // 4: Profile & Account Settings
      const ProfileScreen(),
    ];

    return Scaffold(
      backgroundColor: AppColors.background,
      body: IndexedStack(
        index: _currentIndex,
        children: pages,
      ),
      floatingActionButton: Container(
        width: 64,
        height: 64,
        margin: const EdgeInsets.only(top: 10),
        decoration: BoxDecoration(
          color: AppColors.primaryNavy,
          shape: BoxShape.circle,
          boxShadow: [
            BoxShadow(
              color: AppColors.primaryNavy.withValues(alpha: 0.35),
              blurRadius: 12.0,
              offset: const Offset(0, 4),
            ),
          ],
          border: Border.all(color: AppColors.cardWhite, width: 3.5),
        ),
        child: FloatingActionButton(
          elevation: 0,
          highlightElevation: 0,
          backgroundColor: Colors.transparent,
          foregroundColor: AppColors.textWhite,
          onPressed: _handleCenterAction,
          tooltip: 'Start Shopping Session',
          child: const Icon(
            Icons.qr_code_scanner_rounded,
            size: 30,
            color: AppColors.textWhite,
          ),
        ),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      bottomNavigationBar: CustomBottomNavBar(
        currentIndex: _currentIndex,
        onTabSelected: _onTabSelected,
        onCenterActionTap: _handleCenterAction,
        cartBadgeCount: widget.cartBadgeCount,
        unreadMessagesCount: widget.unreadMessagesCount,
      ),
    );
  }
}

/// Session Pop-Up Modal (CUST-06: UI/Mobile/Session Pop-Up.png)
class _SessionStartModalSheet extends StatelessWidget {
  final VoidCallback onConfirm;

  const _SessionStartModalSheet({required this.onConfirm});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.vertical(top: Radius.circular(AppDimensions.radiusLarge)),
      ),
      padding: const EdgeInsets.all(AppDimensions.paddingLarge),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Handle bar
            Container(
              width: 40,
              height: 4,
              margin: const EdgeInsets.only(bottom: AppDimensions.space20),
              decoration: BoxDecoration(
                color: AppColors.border,
                borderRadius: BorderRadius.circular(2),
              ),
            ),

            // Icon
            Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                color: AppColors.primaryNavy.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.shopping_bag_outlined,
                size: 42,
                color: AppColors.primaryNavy,
              ),
            ),
            const SizedBox(height: AppDimensions.space16),

            // Title
            const Text(
              'Begin Shopping Session',
              style: TextStyle(
                fontSize: 20.0,
                fontWeight: FontWeight.bold,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: AppDimensions.space8),

            // Description
            const Text(
              'You are at Happy Mart (Sector F-7, Islamabad). Starting a session allows you to scan retail barcodes directly into your personal cart.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 14.0,
                color: AppColors.textSecondary,
                height: 1.4,
              ),
            ),
            const SizedBox(height: AppDimensions.space24),

            // Primary Confirm Button
            PrimaryButton(
              label: 'Start Session Now',
              icon: const Icon(
                Icons.qr_code_scanner_rounded,
                color: AppColors.textWhite,
                size: 20,
              ),
              onPressed: onConfirm,
            ),
            const SizedBox(height: AppDimensions.space12),

            // Cancel Button
            PrimaryButton(
              label: 'Cancel',
              isOutlined: true,
              backgroundColor: AppColors.cardWhite,
              textColor: AppColors.textSecondary,
              onPressed: () => Navigator.pop(context),
            ),
            const SizedBox(height: AppDimensions.space8),
          ],
        ),
      ),
    );
  }
}
