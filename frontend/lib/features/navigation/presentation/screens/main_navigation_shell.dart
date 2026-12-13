import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/checkout_api.dart';
import '../../../../core/constants/app_colors.dart';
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
import '../../../session/presentation/screens/cart_review_screen.dart';
import '../../../session/presentation/screens/session_screen.dart';

/// Customer Main Navigation Shell (Matching Happy Mart design)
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
    this.unreadMessagesCount = 0,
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
    CheckoutApi.warmUp();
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
    final callback = widget.onStartSessionTap;
    if (callback != null) {
      callback();
      return;
    }
    _showStartSessionModal(context);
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
          final currentState = _sessionBloc.state;
          if (currentState is SessionActive) {
            _navigateToSessionScreen(context, currentState.session);
            return;
          }

          _sessionBloc.add(const SessionStartRequested());

          if (context.mounted) {
            showDialog(
              context: context,
              barrierDismissible: false,
              builder: (_) => const PopScope(
                canPop: false,
                child: Center(
                  child: Card(
                    child: Padding(
                      padding: EdgeInsets.symmetric(horizontal: 24, vertical: 20),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          CircularProgressIndicator(),
                          SizedBox(width: 16),
                          Text('Starting session...'),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            );
          }

          final nextState = await _sessionBloc.stream.firstWhere(
            (s) => s is SessionActive || s is SessionError,
          );

          if (context.mounted) {
            Navigator.of(context, rootNavigator: true).pop();
          }

          if (nextState is SessionActive && context.mounted) {
            _navigateToSessionScreen(context, nextState.session);
          } else if (nextState is SessionError && context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(nextState.message),
                backgroundColor: AppColors.alertRed,
              ),
            );
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<SessionBloc, SessionState>(
      bloc: _sessionBloc,
      builder: (context, sessionState) {
        final activeSession =
            sessionState is SessionActive ? sessionState.session : null;
        final pages = [
          HomeScreen(
            productRepository: widget.productRepository,
            onStartScanTap: _handleCenterAction,
            activeSessionId: activeSession?.sessionId,
          ),
          MessagesTabScreen(activeSessionId: activeSession?.sessionId),
          const SizedBox.shrink(),
          activeSession != null
              ? BlocProvider<SessionBloc>.value(
                  value: _sessionBloc,
                  child: const CartReviewScreen(),
                )
              : CartTabScreen(
                  onStartSessionTap: _handleCenterAction,
                ),
          ProfileScreen(activeSessionId: activeSession?.sessionId),
        ];

        final effectiveCartBadge = activeSession != null
            ? activeSession.itemCount
            : widget.cartBadgeCount;

        return Scaffold(
          backgroundColor: Colors.white,
          body: IndexedStack(
            index: _currentIndex,
            children: pages,
          ),
          bottomNavigationBar: CustomBottomNavBar(
            currentIndex: _currentIndex,
            onTabSelected: _onTabSelected,
            onCenterActionTap: _handleCenterAction,
            cartBadgeCount: effectiveCartBadge,
            unreadMessagesCount: widget.unreadMessagesCount,
          ),
        );
      },
    );
  }
}

/// Session Pop-Up Modal matching Happy Mart Mockup (Right Panel)
class _SessionStartModalSheet extends StatelessWidget {
  final VoidCallback onConfirm;

  static const Color brandNavy = Color(0xFF1A3D63);

  const _SessionStartModalSheet({required this.onConfirm});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: brandNavy, width: 2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.15),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const SizedBox(height: 12),

          // Center Graphic: start_session_icon2.png
          Image.asset(
            'assets/images/start_session_icon2.png',
            width: 100,
            height: 90,
            fit: BoxFit.contain,
          ),
          const SizedBox(height: 28),

          // Two Action Buttons Row
          Row(
            children: [
              // 1. Solid Navy "Start Session" Button
              Expanded(
                child: GestureDetector(
                  onTap: onConfirm,
                  child: Container(
                    height: 46,
                    decoration: BoxDecoration(
                      color: brandNavy,
                      borderRadius: BorderRadius.circular(10),
                      boxShadow: [
                        BoxShadow(
                          color: brandNavy.withValues(alpha: 0.3),
                          blurRadius: 6,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    alignment: Alignment.center,
                    child: const Text(
                      'Start Session',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 14),

              // 2. Outlined "Cancel" Button
              Expanded(
                child: GestureDetector(
                  onTap: () => Navigator.pop(context),
                  child: Container(
                    height: 46,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: brandNavy, width: 1.5),
                    ),
                    alignment: Alignment.center,
                    child: const Text(
                      'Cancel',
                      style: TextStyle(
                        color: brandNavy,
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
        ],
      ),
    );
  }
}
