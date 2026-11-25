import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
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
              ),
            );
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      HomeScreen(
        productRepository: widget.productRepository,
        onStartScanTap: _handleCenterAction,
      ),
      const MessagesTabScreen(),
      const SizedBox.shrink(),
      CartTabScreen(
        onStartSessionTap: _handleCenterAction,
      ),
      const ProfileScreen(),
    ];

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
        cartBadgeCount: widget.cartBadgeCount,
        unreadMessagesCount: widget.unreadMessagesCount,
      ),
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

          // Center Graphic: Big Navy Icon of Hand Holding Phone
          Container(
            width: 100,
            height: 90,
            alignment: Alignment.center,
            child: Stack(
              alignment: Alignment.center,
              children: [
                Icon(
                  Icons.phone_iphone_rounded,
                  size: 72,
                  color: brandNavy,
                ),
                Positioned(
                  left: 14,
                  bottom: 12,
                  child: Icon(
                    Icons.pan_tool_rounded,
                    size: 38,
                    color: brandNavy.withValues(alpha: 0.9),
                  ),
                ),
                Positioned(
                  right: 22,
                  top: 26,
                  child: Container(
                    width: 18,
                    height: 18,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      shape: BoxShape.circle,
                      border: Border.all(color: brandNavy, width: 1.5),
                    ),
                    child: const Center(
                      child: Icon(
                        Icons.qr_code_rounded,
                        size: 11,
                        color: brandNavy,
                      ),
                    ),
                  ),
                ),
              ],
            ),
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
