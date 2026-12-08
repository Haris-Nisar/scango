import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/custom_text_field.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/status_badge.dart';
import '../../../session/data/models/session_model.dart';
import '../../data/repositories/cashier_repository.dart';
import 'cashier_verification_screen.dart';

/// Cashier Lookup Home Screen (Screen CASH-01)
/// Reference: docs/FRONTEND_SPEC.md Section B & reference/UI/cashier/Home.png
class CashierHomeScreen extends StatefulWidget {
  final CashierRepository? repository;
  final String userRole;
  final String counterId;
  final void Function(SessionModel)? onSessionVerified;

  const CashierHomeScreen({
    super.key,
    this.repository,
    this.userRole = 'CASHIER',
    this.counterId = 'Counter #01',
    this.onSessionVerified,
  });

  @override
  State<CashierHomeScreen> createState() => _CashierHomeScreenState();
}

class _CashierHomeScreenState extends State<CashierHomeScreen> {
  late final CashierRepository _repository;
  final TextEditingController _searchController = TextEditingController();
  final _formKey = GlobalKey<FormState>();

  bool _isLoading = false;
  String? _errorMessage;
  SessionModel? _foundSession;

  // Quick lookup mock queue for rapid cashier testing & operation
  final List<String> _quickSessions = const [
    '233689-SE',
    'SE-104928-AU',
    '559124-SE',
  ];

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? DefaultCashierRepository();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  bool get _isAuthorized =>
      widget.userRole == 'CASHIER' || widget.userRole == 'STORE_MANAGER';

  Future<void> _handleSearch() async {
    setState(() {
      _errorMessage = null;
    });

    final query = _searchController.text.trim();
    if (query.isEmpty) {
      setState(() {
        _errorMessage = 'Please enter a Session ID or Cash OTP code';
      });
      return;
    }

    setState(() {
      _isLoading = true;
    });

    try {
      final session = await _repository.lookupSession(query);
      setState(() {
        _foundSession = session;
        _isLoading = false;
      });

      if (widget.onSessionVerified != null) {
        widget.onSessionVerified!(session);
      }
    } catch (e) {
      setState(() {
        _isLoading = false;
        _foundSession = null;
        _errorMessage = e.toString().replaceAll('Exception: ', '');
      });
    }
  }

  void _clearSearch() {
    _searchController.clear();
    setState(() {
      _errorMessage = null;
      _foundSession = null;
    });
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
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(
            horizontal: AppDimensions.space20,
            vertical: AppDimensions.space16,
          ),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 640),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _buildHeaderCard(),
                  const SizedBox(height: AppDimensions.space20),
                  _buildIllustration(),
                  const SizedBox(height: AppDimensions.space24),
                  _buildSearchCard(),
                  const SizedBox(height: AppDimensions.space20),
                  if (_errorMessage != null) ...[
                    _buildErrorAlert(),
                    const SizedBox(height: AppDimensions.space16),
                  ],
                  if (_foundSession != null) ...[
                    _buildSessionResultCard(_foundSession!),
                    const SizedBox(height: AppDimensions.space20),
                  ],
                  _buildQuickLookupQueue(),
                ],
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
      title: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Payment Verification',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: AppColors.textWhite,
            ),
          ),
          Text(
            'Cashier Workflow Management',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w400,
              color: AppColors.textWhite.withValues(alpha: 0.8),
            ),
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
                color: Colors.white.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.storefront,
                    color: AppColors.textWhite,
                    size: 16,
                  ),
                  const SizedBox(width: AppDimensions.space6),
                  Text(
                    widget.counterId,
                    style: const TextStyle(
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

  Widget _buildHeaderCard() {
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
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(AppDimensions.space12),
            decoration: BoxDecoration(
              color: AppColors.primaryNavy.withValues(alpha: 0.1),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.point_of_sale,
              color: AppColors.primaryNavy,
              size: 28,
            ),
          ),
          const SizedBox(width: AppDimensions.space16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Fast-Track Counter Workstation',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: AppDimensions.space4),
                Text(
                  'Verify customer sessions and confirm cash tender settlements',
                  style: TextStyle(
                    fontSize: 13,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildIllustration() {
    return Center(
      child: Column(
        children: [
          Container(
            width: 100,
            height: 100,
            decoration: BoxDecoration(
              color: AppColors.primaryNavy.withValues(alpha: 0.08),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.receipt_long,
              size: 54,
              color: AppColors.primaryNavy,
            ),
          ),
          const SizedBox(height: AppDimensions.space12),
          const Text(
            'Session ID Lookup',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: AppDimensions.space4),
          const Text(
            'Enter the 6-digit session reference or scan customer barcode',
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

  Widget _buildSearchCard() {
    return Container(
      padding: const EdgeInsets.all(AppDimensions.space20),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
        border: Border.all(color: AppColors.borderLight),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            CustomTextField(
              key: const Key('cashier_search_input'),
              label: 'Session ID',
              hintText: 'Enter Session ID here...',
              controller: _searchController,
              keyboardType: TextInputType.text,
              prefixIcon: const Icon(
                Icons.search,
                color: AppColors.primaryNavy,
              ),
              suffixIcon: _searchController.text.isNotEmpty
                  ? IconButton(
                      key: const Key('clear_search_button'),
                      icon: const Icon(
                        Icons.clear,
                        color: AppColors.textSecondary,
                        size: 20,
                      ),
                      onPressed: _clearSearch,
                    )
                  : null,
              onChanged: (_) {
                setState(() {});
              },
              onSubmitted: (_) => _handleSearch(),
            ),
            const SizedBox(height: AppDimensions.space20),
            PrimaryButton(
              key: const Key('verify_session_button'),
              label: 'Verify',
              isLoading: _isLoading,
              icon: const Icon(Icons.check_circle_outline, size: 20),
              onPressed: _isLoading ? null : _handleSearch,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildErrorAlert() {
    return Container(
      key: const Key('cashier_error_alert'),
      padding: const EdgeInsets.all(AppDimensions.space12),
      decoration: BoxDecoration(
        color: AppColors.alertLight,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(
          color: AppColors.alertRed.withValues(alpha: 0.3),
        ),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.error_outline,
            color: AppColors.alertRed,
            size: 22,
          ),
          const SizedBox(width: AppDimensions.space12),
          Expanded(
            child: Text(
              _errorMessage!,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w500,
                color: AppColors.alertRed,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSessionResultCard(SessionModel session) {
    return Container(
      key: const Key('cashier_session_result_card'),
      padding: const EdgeInsets.all(AppDimensions.space16),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.primaryNavy.withValues(alpha: 0.3)),
        boxShadow: [
          BoxShadow(
            color: AppColors.primaryNavy.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                session.sessionId,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppColors.primaryNavy,
                ),
              ),
              StatusBadge(
                type: session.status == 'PAID'
                    ? BadgeType.paid
                    : BadgeType.pending,
                customText: session.status,
              ),
            ],
          ),
          const Divider(height: AppDimensions.space20),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Customer: ${session.customerName}',
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: AppColors.textPrimary,
                ),
              ),
              Text(
                '${session.itemCount} item(s)',
                style: const TextStyle(
                  fontSize: 13,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.space8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Payable Total:',
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                ),
              ),
              Text(
                'PKR ${session.totalAmount.toStringAsFixed(2)}',
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: AppColors.primaryNavy,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.space16),
          PrimaryButton(
            key: const Key('proceed_to_verification_button'),
            label: 'Verify Cash Settlement',
            icon: const Icon(Icons.arrow_forward, size: 18),
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => CashierVerificationScreen(
                    session: session,
                    repository: _repository,
                    counterId: widget.counterId,
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildQuickLookupQueue() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Quick Lookup Suggestions',
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: AppColors.textSecondary,
          ),
        ),
        const SizedBox(height: AppDimensions.space8),
        Wrap(
          spacing: AppDimensions.space8,
          runSpacing: AppDimensions.space8,
          children: _quickSessions.map((id) {
            return ActionChip(
              key: Key('quick_chip_$id'),
              avatar: const Icon(
                Icons.tag,
                size: 14,
                color: AppColors.primaryNavy,
              ),
              label: Text(
                id,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: AppColors.primaryNavy,
                ),
              ),
              backgroundColor: AppColors.surfaceLight,
              onPressed: () {
                _searchController.text = id;
                _handleSearch();
              },
            );
          }).toList(),
        ),
      ],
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
                'Cashier Terminal Locked',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: AppDimensions.space8),
              const Text(
                'This workstation is restricted to authorized CASHIER and STORE_MANAGER accounts.',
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
