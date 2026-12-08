import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/custom_text_field.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/status_badge.dart';
import '../../data/models/guard_feed_session.dart';
import '../../data/models/guard_kpi_model.dart';
import '../../data/repositories/guard_repository.dart';
import 'guard_scan_screen.dart';
import 'guard_bill_slip_screen.dart';
import 'guard_security_alert_slip_screen.dart';

/// Gate Guard Real-Time Activity Feed Dashboard (Screen GUARD-01)
/// Reference: docs/FRONTEND_SPEC.md Screen GUARD-01 & reference/UI/gate_guard/Home.png
class GuardDashboardScreen extends StatefulWidget {
  final GuardRepository? repository;
  final String userRole;
  final String gateId;
  final VoidCallback? onScanPressed;
  final void Function(GuardFeedSession)? onSessionTap;

  const GuardDashboardScreen({
    super.key,
    this.repository,
    this.userRole = 'GATE_GUARD',
    this.gateId = 'Exit Gate #01',
    this.onScanPressed,
    this.onSessionTap,
  });

  @override
  State<GuardDashboardScreen> createState() => _GuardDashboardScreenState();
}

class _GuardDashboardScreenState extends State<GuardDashboardScreen> {
  late final GuardRepository _repository;
  final TextEditingController _searchController = TextEditingController();

  GuardKpiModel _kpis = const GuardKpiModel();
  List<GuardFeedSession> _sessions = [];
  bool _isLoading = true;
  String _selectedFilter = 'ALL'; // 'ALL', 'PAID', 'PENDING'
  StreamSubscription<List<GuardFeedSession>>? _feedSubscription;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? DefaultGuardRepository();
    _loadDashboardData();
    _subscribeToFeed();
  }

  @override
  void dispose() {
    _searchController.dispose();
    _feedSubscription?.cancel();
    super.dispose();
  }

  bool get _isAuthorized =>
      widget.userRole == 'GATE_GUARD' || widget.userRole == 'STORE_MANAGER';

  Future<void> _loadDashboardData() async {
    setState(() {
      _isLoading = true;
    });

    try {
      final kpiFuture = _repository.getKpis();
      final sessionsFuture = _repository.getRecentSessions(
        statusFilter: _selectedFilter,
        searchQuery: _searchController.text,
      );

      final results = await Future.wait([kpiFuture, sessionsFuture]);

      if (!mounted) return;
      setState(() {
        _kpis = results[0] as GuardKpiModel;
        _sessions = results[1] as List<GuardFeedSession>;
        _isLoading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
      });
    }
  }

  void _subscribeToFeed() {
    _feedSubscription?.cancel();
    _feedSubscription = _repository.streamFeed().listen((liveSessions) {
      if (!mounted) return;
      var filtered = List<GuardFeedSession>.from(liveSessions);

      if (_selectedFilter != 'ALL') {
        if (_selectedFilter == 'PAID') {
          filtered = filtered.where((s) => s.status == 'PAID').toList();
        } else if (_selectedFilter == 'PENDING') {
          filtered = filtered.where((s) => s.status == 'PENDING_PAYMENT').toList();
        }
      }

      if (_searchController.text.trim().isNotEmpty) {
        final q = _searchController.text.trim().toLowerCase();
        filtered = filtered.where((s) =>
            s.sessionId.toLowerCase().contains(q) ||
            s.displayId.toLowerCase().contains(q) ||
            s.customerName.toLowerCase().contains(q)).toList();
      }

      setState(() {
        _sessions = filtered;
      });
    });
  }

  Future<void> _applyFilter(String filter) async {
    setState(() {
      _selectedFilter = filter;
    });
    final filtered = await _repository.getRecentSessions(
      statusFilter: filter,
      searchQuery: _searchController.text,
    );
    if (!mounted) return;
    setState(() {
      _sessions = filtered;
    });
  }

  Future<void> _onSearchChanged(String query) async {
    final results = await _repository.getRecentSessions(
      statusFilter: _selectedFilter,
      searchQuery: query,
    );
    if (!mounted) return;
    setState(() {
      _sessions = results;
    });
  }

  String _formatTime(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes} mins ago';
    final hour = dt.hour == 0 ? 12 : (dt.hour > 12 ? dt.hour - 12 : dt.hour);
    final minute = dt.minute.toString().padLeft(2, '0');
    final period = dt.hour >= 12 ? 'PM' : 'AM';
    return '$hour:$minute $period';
  }

  @override
  Widget build(BuildContext context) {
    if (!_isAuthorized) {
      return _buildUnauthorizedView();
    }

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: _buildAppBar(),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _loadDashboardData,
          color: AppColors.primaryNavy,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.symmetric(
              horizontal: AppDimensions.space20,
              vertical: AppDimensions.space16,
            ),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 840),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildHeaderBanner(),
                    const SizedBox(height: AppDimensions.space20),
                    _buildKpiGrid(),
                    const SizedBox(height: AppDimensions.space24),
                    _buildLiveFeedHeader(),
                    const SizedBox(height: AppDimensions.space12),
                    _buildFilterTabs(),
                    const SizedBox(height: AppDimensions.space16),
                    _buildSessionsList(),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    return AppBar(
      backgroundColor: AppColors.primaryNavy,
      elevation: 0,
      title: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(AppDimensions.space6),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
            ),
            child: const Icon(
              Icons.storefront,
              color: AppColors.textWhite,
              size: 20,
            ),
          ),
          const SizedBox(width: AppDimensions.space12),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Happy Mart - Exit Guard',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textWhite,
                ),
              ),
              Text(
                widget.gateId,
                style: TextStyle(
                  fontSize: 12,
                  color: AppColors.textWhite.withValues(alpha: 0.8),
                ),
              ),
            ],
          ),
        ],
      ),
      actions: [
        Padding(
          padding: const EdgeInsets.only(right: AppDimensions.space16),
          child: Center(
            child: Container(
              padding: const EdgeInsets.symmetric(
                horizontal: AppDimensions.space12,
                vertical: AppDimensions.space4,
              ),
              decoration: BoxDecoration(
                color: AppColors.successGreen.withValues(alpha: 0.2),
                borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                border: Border.all(
                  color: AppColors.successGreen.withValues(alpha: 0.4),
                ),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.shield,
                    color: AppColors.textWhite,
                    size: 14,
                  ),
                  SizedBox(width: AppDimensions.space6),
                  Text(
                    'On Duty',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textWhite,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildHeaderBanner() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: CustomTextField(
                  key: const Key('guard_search_input'),
                  hintText: 'Search by Session ID or Customer...',
                  controller: _searchController,
                  prefixIcon: const Icon(
                    Icons.search,
                    color: AppColors.primaryNavy,
                    size: 20,
                  ),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          key: const Key('clear_guard_search'),
                          icon: const Icon(
                            Icons.clear,
                            size: 18,
                            color: AppColors.textSecondary,
                          ),
                          onPressed: () {
                            _searchController.clear();
                            _onSearchChanged('');
                          },
                        )
                      : null,
                  onChanged: (val) {
                    setState(() {});
                    _onSearchChanged(val);
                  },
                ),
              ),
              const SizedBox(width: AppDimensions.space12),
              PrimaryButton(
                key: const Key('guard_scan_qr_button'),
                label: 'Scan QR',
                icon: const Icon(Icons.qr_code_scanner, size: 20),
                onPressed: widget.onScanPressed ??
                    () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => GuardScanScreen(
                            repository: _repository,
                            gateId: widget.gateId,
                          ),
                        ),
                      );
                    },
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildKpiGrid() {
    return LayoutBuilder(
      key: const Key('guard_kpi_section'),
      builder: (context, constraints) {
        final isWide = constraints.maxWidth >= 600;
        final cardWidth = isWide
            ? (constraints.maxWidth - (AppDimensions.space12 * 3)) / 4
            : (constraints.maxWidth - AppDimensions.space12) / 2;

        return Wrap(
          spacing: AppDimensions.space12,
          runSpacing: AppDimensions.space12,
          children: [
            _buildKpiCard(
              title: 'Active Session',
              value: '${_kpis.activeSessions}',
              icon: Icons.shopping_bag_outlined,
              iconColor: AppColors.primaryNavy,
              cardWidth: cardWidth,
            ),
            _buildKpiCard(
              title: 'Completed Today',
              value: '${_kpis.completedToday}',
              icon: Icons.check_circle_outline,
              iconColor: AppColors.successGreen,
              cardWidth: cardWidth,
            ),
            _buildKpiCard(
              title: 'Unpaid Alerts',
              value: '${_kpis.unpaidAlerts}',
              icon: Icons.shield_outlined,
              iconColor: _kpis.unpaidAlerts > 0
                  ? AppColors.alertRed
                  : AppColors.warningAmber,
              cardWidth: cardWidth,
            ),
            _buildKpiCard(
              title: 'Average Exit Time',
              value: '${_kpis.averageExitTimeSeconds}s',
              icon: Icons.timer_outlined,
              iconColor: AppColors.secondaryNavy,
              cardWidth: cardWidth,
            ),
          ],
        );
      },
    );
  }

  Widget _buildKpiCard({
    required String title,
    required String value,
    required IconData icon,
    required Color iconColor,
    required double cardWidth,
  }) {
    return Container(
      width: cardWidth,
      padding: const EdgeInsets.all(AppDimensions.space12),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textSecondary,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const SizedBox(width: AppDimensions.space4),
              Icon(icon, color: iconColor, size: 20),
            ],
          ),
          const SizedBox(height: AppDimensions.space8),
          Text(
            value,
            style: const TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.bold,
              color: AppColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLiveFeedHeader() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        const Text(
          'Recent Session - Auto Updating',
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: AppColors.textPrimary,
          ),
        ),
        const StatusBadge(
          key: Key('guard_streaming_badge'),
          type: BadgeType.streaming,
          customText: 'Streaming',
        ),
      ],
    );
  }

  Widget _buildFilterTabs() {
    return Row(
      children: [
        _buildFilterChip('ALL', 'All', const Key('filter_all')),
        const SizedBox(width: AppDimensions.space8),
        _buildFilterChip('PAID', 'Paid', const Key('filter_paid')),
        const SizedBox(width: AppDimensions.space8),
        _buildFilterChip('PENDING', 'Pending', const Key('filter_pending')),
      ],
    );
  }

  Widget _buildFilterChip(String filterKey, String label, Key key) {
    final isSelected = _selectedFilter == filterKey;
    return ChoiceChip(
      key: key,
      label: Text(
        label,
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
          color: isSelected ? AppColors.textWhite : AppColors.textPrimary,
        ),
      ),
      selected: isSelected,
      selectedColor: AppColors.primaryNavy,
      backgroundColor: AppColors.surfaceLight,
      showCheckmark: false,
      onSelected: (_) => _applyFilter(filterKey),
    );
  }

  Widget _buildSessionsList() {
    if (_isLoading) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(AppDimensions.space32),
          child: CircularProgressIndicator(
            color: AppColors.primaryNavy,
          ),
        ),
      );
    }

    if (_sessions.isEmpty) {
      return Container(
        key: const Key('guard_empty_feed'),
        padding: const EdgeInsets.all(AppDimensions.space32),
        decoration: BoxDecoration(
          color: AppColors.cardWhite,
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          border: Border.all(color: AppColors.borderLight),
        ),
        child: Column(
          children: [
            Icon(
              Icons.inbox_outlined,
              size: 48,
              color: AppColors.textMuted,
            ),
            const SizedBox(height: AppDimensions.space12),
            const Text(
              'No Sessions Found',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: AppDimensions.space4),
            Text(
              'No shopping sessions match the current filter or search criteria.',
              style: TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      );
    }

    return ListView.separated(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: _sessions.length,
      separatorBuilder: (_, _) => const SizedBox(height: AppDimensions.space12),
      itemBuilder: (context, index) {
        final session = _sessions[index];
        return _buildSessionCard(session);
      },
    );
  }

  Widget _buildSessionCard(GuardFeedSession session) {
    final isPaid = session.status == 'PAID';

    return InkWell(
      key: Key('guard_session_card_${session.displayId}'),
      onTap: () {
        if (widget.onSessionTap != null) {
          widget.onSessionTap!(session);
        } else {
          final payload = {
            'session_id': session.sessionId,
            'receipt_no': session.displayId.contains('-SE')
                ? session.displayId
                : '${session.displayId}-SE',
            'customer_name': session.customerName,
            'total_amount': session.totalAmount,
            'payment_method': session.paymentMethod,
            'status': session.status,
            'issued_at': session.timestamp.toIso8601String(),
          };

          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (ctx) => isPaid
                  ? GuardBillSlipScreen(
                      verificationData: payload,
                      repository: _repository,
                      onClose: () => Navigator.of(ctx).pop(),
                    )
                  : GuardSecurityAlertSlipScreen(
                      alertData: payload,
                      repository: _repository,
                      onClose: () => Navigator.of(ctx).pop(),
                    ),
            ),
          );
        }
      },
      borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
      child: Container(
        padding: const EdgeInsets.all(AppDimensions.space16),
        decoration: BoxDecoration(
          color: AppColors.cardWhite,
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          border: Border.all(
            color: isPaid
                ? AppColors.borderLight
                : AppColors.warningAmber.withValues(alpha: 0.5),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Top Row: Session ID & Status Badge
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.receipt,
                      size: 16,
                      color: AppColors.primaryNavy,
                    ),
                    const SizedBox(width: AppDimensions.space6),
                    Text(
                      session.displayId,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.bold,
                        color: AppColors.primaryNavy,
                      ),
                    ),
                  ],
                ),
                StatusBadge(
                  type: isPaid ? BadgeType.paid : BadgeType.pending,
                  customText: isPaid ? 'PAID' : 'PENDING',
                ),
              ],
            ),
            const Divider(height: AppDimensions.space16),
            // Middle Row: Customer Name, Payment Method, Item Count
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    session.customerName,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppDimensions.space8,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceLight,
                    borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
                  ),
                  child: Text(
                    session.paymentMethod,
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ),
                const SizedBox(width: AppDimensions.space8),
                Text(
                  '${session.itemCount} Item(s)',
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppDimensions.space8),
            // Bottom Row: Timestamp & Total Amount
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  _formatTime(session.timestamp),
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textMuted,
                  ),
                ),
                Text(
                  'PKR ${session.totalAmount.toStringAsFixed(2)}',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: AppColors.primaryNavy,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildUnauthorizedView() {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Access Denied'),
        backgroundColor: AppColors.alertRed,
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(AppDimensions.space24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(
                Icons.lock_outline,
                size: 64,
                color: AppColors.alertRed,
              ),
              const SizedBox(height: AppDimensions.space16),
              const Text(
                'Gate Guard Terminal Locked',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: AppDimensions.space8),
              const Text(
                'This terminal is restricted to authorized GATE_GUARD and STORE_MANAGER accounts.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 14,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
