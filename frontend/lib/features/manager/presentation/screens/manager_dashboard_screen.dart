import 'package:material_ui/material_ui.dart';
import 'package:intl/intl.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/status_badge.dart';
import '../../data/models/manager_metrics_model.dart';
import '../../data/repositories/manager_repository.dart';

/// Store Manager Executive Dashboard (Screen MGR-01)
/// Reference: docs/FRONTEND_SPEC.md Screen MGR-01 & docs/TECHNICAL_ARCHITECTURE.md Section 13 & 20
class ManagerDashboardScreen extends StatefulWidget {
  final ManagerRepository? repository;
  final String userRole;
  final String storeId;
  final VoidCallback? onRefresh;
  final VoidCallback? onLogout;

  const ManagerDashboardScreen({
    super.key,
    this.repository,
    this.userRole = 'STORE_MANAGER',
    this.storeId = 'STORE-ISB-01',
    this.onRefresh,
    this.onLogout,
  });

  @override
  State<ManagerDashboardScreen> createState() => _ManagerDashboardScreenState();
}

class _ManagerDashboardScreenState extends State<ManagerDashboardScreen> {
  late final ManagerRepository _repository;
  ManagerMetricsModel? _metrics;
  bool _isLoading = true;
  String? _errorMessage;

  final NumberFormat _currencyFormatter = NumberFormat('#,##0.00', 'en_US');

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? DefaultManagerRepository();
    _loadMetrics();
  }

  bool get _isAuthorized => widget.userRole == 'STORE_MANAGER';

  Future<void> _loadMetrics() async {
    if (!_isAuthorized) return;
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final metrics = await _repository.getMetrics(storeId: widget.storeId);
      if (!mounted) return;
      setState(() {
        _metrics = metrics;
        _isLoading = false;
      });
      widget.onRefresh?.call();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _errorMessage = 'Failed to load floor analytics. Please try again.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_isAuthorized) {
      return Scaffold(
        backgroundColor: AppColors.background,
        appBar: AppBar(
          title: const Text('Access Denied', style: TextStyle(color: Colors.white)),
          backgroundColor: AppColors.primaryNavy,
        ),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(AppDimensions.paddingLarge),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.gpp_bad_outlined, size: 72, color: AppColors.alertRed),
                const SizedBox(height: 16),
                const Text(
                  'Store Manager Access Only',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Your current role (${widget.userRole}) lacks authorization to view the Executive Operations Dashboard.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 14, color: AppColors.textSecondary),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _loadMetrics,
          color: AppColors.primaryNavy,
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              _buildSliverAppBar(),
              if (_isLoading)
                const SliverFillRemaining(
                  child: Center(
                    child: CircularProgressIndicator(color: AppColors.primaryNavy),
                  ),
                )
              else if (_errorMessage != null)
                SliverFillRemaining(
                  child: Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.error_outline, size: 48, color: AppColors.alertRed),
                        const SizedBox(height: 12),
                        Text(
                          _errorMessage!,
                          style: const TextStyle(color: AppColors.textPrimary, fontSize: 16),
                        ),
                        const SizedBox(height: 16),
                        ElevatedButton.icon(
                          onPressed: _loadMetrics,
                          icon: const Icon(Icons.refresh),
                          label: const Text('Retry'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.primaryNavy,
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              else if (_metrics != null)
                SliverPadding(
                  padding: const EdgeInsets.all(AppDimensions.paddingMedium),
                  sliver: SliverList(
                    delegate: SliverChildListDelegate([
                      _buildHeaderCard(),
                      const SizedBox(height: 16),
                      _buildKpiGrid(),
                      const SizedBox(height: 20),
                      LayoutBuilder(
                        builder: (context, constraints) {
                          final isWide = constraints.maxWidth >= 900;
                          if (isWide) {
                            return Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(
                                  flex: 6,
                                  child: Column(
                                    children: [
                                      _buildHourlyRevenueCard(),
                                      const SizedBox(height: 16),
                                      _buildPaymentDistributionCard(),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 16),
                                Expanded(
                                  flex: 5,
                                  child: Column(
                                    children: [
                                      _buildCashierPerformanceCard(),
                                      const SizedBox(height: 16),
                                      _buildStaffRosterCard(),
                                      const SizedBox(height: 16),
                                      _buildSecurityAlertsCard(),
                                    ],
                                  ),
                                ),
                              ],
                            );
                          } else {
                            return Column(
                              children: [
                                _buildHourlyRevenueCard(),
                                const SizedBox(height: 16),
                                _buildPaymentDistributionCard(),
                                const SizedBox(height: 16),
                                _buildCashierPerformanceCard(),
                                const SizedBox(height: 16),
                                _buildStaffRosterCard(),
                                const SizedBox(height: 16),
                                _buildSecurityAlertsCard(),
                              ],
                            );
                          }
                        },
                      ),
                      const SizedBox(height: 32),
                    ]),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSliverAppBar() {
    return SliverAppBar(
      pinned: true,
      elevation: 2,
      backgroundColor: AppColors.primaryNavy,
      title: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Icon(Icons.storefront_outlined, color: Colors.white, size: 22),
          ),
          const SizedBox(width: 10),
          const Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  'Scan&Go Manager',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                Text(
                  'Executive Operations Dashboard',
                  style: TextStyle(fontSize: 11, color: Colors.white70),
                ),
              ],
            ),
          ),
        ],
      ),
      actions: [
        IconButton(
          key: const Key('manager_refresh_button'),
          icon: const Icon(Icons.refresh, color: Colors.white),
          tooltip: 'Refresh Metrics',
          onPressed: _loadMetrics,
        ),
        if (widget.onLogout != null)
          IconButton(
            icon: const Icon(Icons.logout, color: Colors.white),
            tooltip: 'Logout',
            onPressed: widget.onLogout,
          ),
      ],
    );
  }

  Widget _buildHeaderCard() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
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
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _metrics?.storeName ?? 'Happy Mart - F-6 Super Market Islamabad',
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: AppColors.primaryNavy,
                  ),
                ),
                const SizedBox(height: 4),
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 4,
                  runSpacing: 2,
                  children: [
                    const Icon(Icons.tag, size: 14, color: AppColors.textSecondary),
                    Text(
                      'Store ID: ${_metrics?.storeId ?? widget.storeId} • ',
                      style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                    ),
                    const Icon(Icons.access_time, size: 14, color: AppColors.textSecondary),
                    const SizedBox(width: 2),
                    Text(
                      DateFormat('EEE, dd MMM yyyy • hh:mm a').format(_metrics?.timestamp ?? DateTime.now()),
                      style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: AppColors.successLight,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.successGreen.withValues(alpha: 0.4)),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.circle, color: AppColors.successGreen, size: 10),
                SizedBox(width: 6),
                Text(
                  'LIVE FLOOR SYNC',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: AppColors.successGreen,
                    letterSpacing: 0.5,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildKpiGrid() {
    final kpis = _metrics?.kpis;
    final activeShoppers = kpis?.activeShoppers ?? 0;
    final completedToday = kpis?.completedToday ?? 0;
    final totalRevenue = kpis?.totalRevenueToday ?? 0.0;
    final avgBasket = kpis?.averageBasketSize ?? 0.0;
    final alertsCount = kpis?.fraudAlertsCount ?? 0;

    return LayoutBuilder(
      builder: (context, constraints) {
        final crossAxisCount = constraints.maxWidth >= 1000
            ? 5
            : constraints.maxWidth >= 600
                ? 3
                : 2;

        return GridView.count(
          crossAxisCount: crossAxisCount,
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          childAspectRatio: constraints.maxWidth < 400 ? 1.2 : 1.4,
          children: [
            _buildKpiCard(
              key: const Key('kpi_active_shoppers'),
              title: 'Active Shoppers',
              value: '$activeShoppers',
              subtitle: 'Currently on floor',
              icon: Icons.people_outline,
              accentColor: AppColors.secondaryNavy,
            ),
            _buildKpiCard(
              key: const Key('kpi_completed_today'),
              title: 'Completed Today',
              value: '$completedToday',
              subtitle: 'Paid & exit cleared',
              icon: Icons.check_circle_outline,
              accentColor: AppColors.successGreen,
            ),
            _buildKpiCard(
              key: const Key('kpi_total_revenue'),
              title: "Today's Revenue",
              value: 'Rs. ${_currencyFormatter.format(totalRevenue)}',
              subtitle: 'FBR GST Compliant',
              icon: Icons.account_balance_wallet_outlined,
              accentColor: const Color(0xFFC5A059),
            ),
            _buildKpiCard(
              key: const Key('kpi_avg_basket'),
              title: 'Avg Basket Size',
              value: '${avgBasket.toStringAsFixed(1)} items',
              subtitle: 'Per transaction',
              icon: Icons.shopping_cart_outlined,
              accentColor: AppColors.primaryNavy,
            ),
            _buildKpiCard(
              key: const Key('kpi_security_alerts'),
              title: 'Security Alerts',
              value: '$alertsCount Alerts',
              subtitle: 'Exit turnstiles & cart',
              icon: Icons.shield_outlined,
              accentColor: alertsCount > 0 ? AppColors.alertRed : AppColors.textSecondary,
              isAlert: alertsCount > 0,
            ),
          ],
        );
      },
    );
  }

  Widget _buildKpiCard({
    required Key key,
    required String title,
    required String value,
    required String subtitle,
    required IconData icon,
    required Color accentColor,
    bool isAlert = false,
  }) {
    return Container(
      key: key,
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
      decoration: BoxDecoration(
        color: isAlert ? AppColors.alertLight : AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(
          color: isAlert ? AppColors.alertRed.withValues(alpha: 0.5) : AppColors.borderLight,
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
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textSecondary,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: accentColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(icon, size: 18, color: accentColor),
              ),
            ],
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: isAlert ? AppColors.alertRed : AppColors.textPrimary,
              ),
            ),
          ),
          Text(
            subtitle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(fontSize: 11, color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }

  Widget _buildHourlyRevenueCard() {
    final points = _metrics?.hourlyRevenueCurve ?? [];
    double maxRevenue = 1.0;
    for (final p in points) {
      if (p.revenue > maxRevenue) maxRevenue = p.revenue;
    }

    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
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
              const Expanded(
                child: Row(
                  children: [
                    Icon(Icons.show_chart, color: AppColors.primaryNavy, size: 20),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        "Today's Hourly Revenue Velocity",
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                          color: AppColors.primaryNavy,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Text(
                  '09:00 - 21:00',
                  style: TextStyle(fontSize: 11, color: AppColors.textSecondary, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 180,
            child: points.isEmpty
                ? const Center(child: Text('No hourly transactions recorded yet.'))
                : Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: points.map((p) {
                      final ratio = (p.revenue / maxRevenue).clamp(0.04, 1.0);
                      final isPeak = p.revenue == maxRevenue && maxRevenue > 0;
                      return Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 2.0),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              if (isPeak)
                                const Icon(Icons.star, size: 10, color: Color(0xFFC5A059)),
                              Container(
                                height: 95 * ratio,
                                decoration: BoxDecoration(
                                  color: isPeak ? const Color(0xFFC5A059) : AppColors.primaryNavy,
                                  borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
                                ),
                              ),
                              const SizedBox(height: 6),
                              RotatedBox(
                                quarterTurns: 1,
                                child: Text(
                                  p.hour,
                                  style: const TextStyle(fontSize: 9, color: AppColors.textSecondary),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
          ),
          const SizedBox(height: 8),
          const Divider(height: 1),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Expanded(
                child: Text(
                  'Trading Velocity Indicator',
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                'Peak Hour: Rs. ${_currencyFormatter.format(maxRevenue)}',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFFC5A059),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentDistributionCard() {
    final dist = _metrics?.paymentDistribution;
    final total = (dist?.totalSettled ?? 0.0);
    final safeTotal = total > 0 ? total : 1.0;

    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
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
              const Expanded(
                child: Row(
                  children: [
                    Icon(Icons.pie_chart_outline, color: AppColors.primaryNavy, size: 20),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Payment Rail Distribution',
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                          color: AppColors.primaryNavy,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Text(
                'Total: Rs. ${_currencyFormatter.format(dist?.totalSettled ?? 0.0)}',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          _buildPaymentRow(
            name: 'JazzCash Mobile Wallet',
            count: dist?.jazzcash.count ?? 0,
            amount: dist?.jazzcash.amount ?? 0.0,
            color: const Color(0xFFD32F2F),
            ratio: (dist?.jazzcash.amount ?? 0.0) / safeTotal,
          ),
          const SizedBox(height: 12),
          _buildPaymentRow(
            name: 'EasyPaisa Mobile Wallet',
            count: dist?.easypaisa.count ?? 0,
            amount: dist?.easypaisa.amount ?? 0.0,
            color: const Color(0xFF00A859),
            ratio: (dist?.easypaisa.amount ?? 0.0) / safeTotal,
          ),
          const SizedBox(height: 12),
          _buildPaymentRow(
            name: 'Cash at Counter',
            count: dist?.cash.count ?? 0,
            amount: dist?.cash.amount ?? 0.0,
            color: const Color(0xFF1B365D),
            ratio: (dist?.cash.amount ?? 0.0) / safeTotal,
          ),
          const SizedBox(height: 12),
          _buildPaymentRow(
            name: 'Debit / Credit Card',
            count: dist?.card.count ?? 0,
            amount: dist?.card.amount ?? 0.0,
            color: const Color(0xFFC5A059),
            ratio: (dist?.card.amount ?? 0.0) / safeTotal,
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentRow({
    required String name,
    required int count,
    required double amount,
    required Color color,
    required double ratio,
  }) {
    final percentage = (ratio * 100).toStringAsFixed(1);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                Container(
                  width: 10,
                  height: 10,
                  decoration: BoxDecoration(color: color, shape: BoxShape.circle),
                ),
                const SizedBox(width: 8),
                Text(
                  name,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
              ],
            ),
            Text(
              'Rs. ${_currencyFormatter.format(amount)} ($count txns)',
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppColors.textPrimary),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Row(
          children: [
            Expanded(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(
                  value: ratio.clamp(0.0, 1.0),
                  backgroundColor: AppColors.surfaceLight,
                  valueColor: AlwaysStoppedAnimation<Color>(color),
                  minHeight: 6,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              '$percentage%',
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.textSecondary),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildCashierPerformanceCard() {
    final cashiers = _metrics?.cashierPerformance ?? [];

    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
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
          const Row(
            children: [
              Icon(Icons.point_of_sale_outlined, color: AppColors.primaryNavy, size: 20),
              SizedBox(width: 8),
              Text(
                'Cashier Counter Performance',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (cashiers.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8.0),
              child: Text(
                'No cash transactions completed through cash counters today.',
                style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
              ),
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: cashiers.length,
              separatorBuilder: (context, index) => const Divider(height: 16),
              itemBuilder: (context, index) {
                final c = cashiers[index];
                return Row(
                  children: [
                    CircleAvatar(
                      radius: 16,
                      backgroundColor: AppColors.primaryNavy.withValues(alpha: 0.1),
                      child: const Icon(Icons.person_outline, size: 18, color: AppColors.primaryNavy),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            c.cashierName,
                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textPrimary),
                          ),
                          Text(
                            'UID: ${c.cashierUid} • ${c.transactionsCount} transactions',
                            style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
                          ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          'Rs. ${_currencyFormatter.format(c.cashCollected)}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppColors.successGreen),
                        ),
                        const Text(
                          'Cash Collected',
                          style: TextStyle(fontSize: 10, color: AppColors.textMuted),
                        ),
                      ],
                    ),
                  ],
                );
              },
            ),
        ],
      ),
    );
  }

  Widget _buildStaffRosterCard() {
    final staff = _metrics?.staffRoster ?? [];

    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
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
          const Row(
            children: [
              Icon(Icons.badge_outlined, color: AppColors.primaryNavy, size: 20),
              SizedBox(width: 8),
              Text(
                'Floor Staff On-Duty Roster',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ListView.separated(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: staff.length,
            separatorBuilder: (context, index) => const Divider(height: 12),
            itemBuilder: (context, index) {
              final member = staff[index];
              return Row(
                children: [
                  Icon(
                    member.role == 'STORE_MANAGER'
                        ? Icons.admin_panel_settings
                        : member.role == 'GATE_GUARD'
                            ? Icons.security
                            : Icons.point_of_sale,
                    size: 18,
                    color: AppColors.secondaryNavy,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          member.name,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textPrimary),
                        ),
                        Text(
                          member.role.replaceAll('_', ' '),
                          style: const TextStyle(fontSize: 10, color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                  ),
                  StatusBadge(
                    type: member.status == 'ON_DUTY' ? BadgeType.paid : BadgeType.pending,
                    customText: member.status,
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildSecurityAlertsCard() {
    final alerts = _metrics?.recentSecurityAlerts ?? [];

    return Container(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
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
              const Expanded(
                child: Row(
                  children: [
                    Icon(Icons.shield_outlined, color: AppColors.primaryNavy, size: 20),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Recent Security & Audit Logs',
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.bold,
                          color: AppColors.primaryNavy,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '${alerts.length} Records',
                style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (alerts.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8.0),
              child: Text(
                'No security anomalies or violations logged.',
                style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
              ),
            )
          else
            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: alerts.length,
              separatorBuilder: (context, index) => const Divider(height: 12),
              itemBuilder: (context, index) {
                final a = alerts[index];
                final isIncident = a.eventType == 'SECURITY_ALERT' ||
                    a.eventType == 'SECURITY_INCIDENT' ||
                    (a.action?.contains('REJECT') ?? false) ||
                    (a.action?.contains('UNPAID') ?? false);

                return Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      isIncident ? Icons.warning_amber_rounded : Icons.info_outline,
                      size: 16,
                      color: isIncident ? AppColors.alertRed : AppColors.secondaryNavy,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            a.action ?? a.eventType ?? 'SYSTEM_EVENT',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: isIncident ? AppColors.alertRed : AppColors.textPrimary,
                            ),
                          ),
                          if (a.description != null || a.sessionId != null)
                            Text(
                              a.description ?? 'Session: ${a.sessionId}',
                              style: const TextStyle(fontSize: 11, color: AppColors.textSecondary),
                            ),
                        ],
                      ),
                    ),
                    Text(
                      DateFormat('hh:mm a').format(a.timestamp),
                      style: const TextStyle(fontSize: 10, color: AppColors.textMuted),
                    ),
                  ],
                );
              },
            ),
        ],
      ),
    );
  }
}
