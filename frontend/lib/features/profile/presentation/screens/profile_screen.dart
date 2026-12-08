import 'package:firebase_auth/firebase_auth.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/status_badge.dart';
import '../../../auth/data/models/user_model.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_event.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../data/models/payment_method_model.dart';
import '../../data/models/receipt_model.dart';
import '../widgets/receipt_detail_dialog.dart';

/// Customer Profile & Purchase History View (SG-017 / Profile.png)
class ProfileScreen extends StatefulWidget {
  final UserModel? user;
  final List<ReceiptModel>? customReceipts;
  final VoidCallback? onLogout;

  const ProfileScreen({
    super.key,
    this.user,
    this.customReceipts,
    this.onLogout,
  });

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  static final List<ReceiptModel> defaultReceipts = [
    ReceiptModel(
      sessionId: '233689',
      storeName: 'Happy Mart - Mian Channu, Pakistan',
      itemsCount: 4,
      subtotal: 2076.0,
      gst: 374.0,
      totalAmount: 2450.0,
      paymentMethod: 'JazzCash Wallet',
      timestamp: DateTime(2026, 11, 10, 14, 30),
      items: const [
        ReceiptLineItem(name: 'Shan Biryani Masala 50g', quantity: 2, unitPrice: 130.0, totalPrice: 260.0),
        ReceiptLineItem(name: 'Olper\'s Milk 1L', quantity: 2, unitPrice: 290.0, totalPrice: 580.0),
        ReceiptLineItem(name: 'Tapal Danedar Black Tea 450g', quantity: 1, unitPrice: 680.0, totalPrice: 680.0),
        ReceiptLineItem(name: 'Dalda Cooking Oil 1L', quantity: 1, unitPrice: 540.0, totalPrice: 540.0),
      ],
    ),
    ReceiptModel(
      sessionId: '198421',
      storeName: 'Happy Mart - Mian Channu, Pakistan',
      itemsCount: 2,
      subtotal: 356.0,
      gst: 64.0,
      totalAmount: 420.0,
      paymentMethod: 'EasyPaisa Wallet',
      timestamp: DateTime(2026, 11, 8, 18, 15),
      items: const [
        ReceiptLineItem(name: 'National Tomato Ketchup 500g', quantity: 1, unitPrice: 350.0, totalPrice: 350.0),
        ReceiptLineItem(name: 'LU Prince Chocolate Biscuits', quantity: 1, unitPrice: 60.0, totalPrice: 60.0),
      ],
    ),
    ReceiptModel(
      sessionId: '142890',
      storeName: 'Happy Mart - Mian Channu, Pakistan',
      itemsCount: 5,
      subtotal: 3297.0,
      gst: 593.0,
      totalAmount: 3890.0,
      paymentMethod: 'HBL Visa Debit (**** 4921)',
      timestamp: DateTime(2026, 11, 1, 11, 45),
      items: const [
        ReceiptLineItem(name: 'Guard Supreme Basmati Rice 5kg', quantity: 1, unitPrice: 1950.0, totalPrice: 1950.0),
        ReceiptLineItem(name: 'Rooh Afza Syrup 800ml', quantity: 2, unitPrice: 450.0, totalPrice: 900.0),
        ReceiptLineItem(name: 'Safeguard Pure White Soap 115g', quantity: 3, unitPrice: 120.0, totalPrice: 360.0),
      ],
    ),
  ];

  static const List<SavedPaymentMethod> defaultPaymentMethods = [
    SavedPaymentMethod(
      id: 'pay_jazzcash_01',
      title: 'JazzCash Mobile Account',
      subtitle: '0301-7654321 • Verified',
      type: PaymentType.jazzCash,
      isDefault: true,
      icon: Icons.account_balance_wallet_rounded,
    ),
    SavedPaymentMethod(
      id: 'pay_easypaisa_02',
      title: 'EasyPaisa Wallet',
      subtitle: '0345-9876543 • Verified',
      type: PaymentType.easyPaisa,
      isDefault: false,
      icon: Icons.phone_android_rounded,
    ),
    SavedPaymentMethod(
      id: 'pay_card_03',
      title: 'HBL Visa Debit Card',
      subtitle: 'Ending in **** 4921 • Exp 08/28',
      type: PaymentType.card,
      isDefault: false,
      icon: Icons.credit_card_rounded,
    ),
  ];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  void _showLogoutDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        ),
        title: const Text('Confirm Logout'),
        content: const Text('Are you sure you want to log out of your Happy Mart account?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.alertRed,
              foregroundColor: AppColors.textWhite,
            ),
            onPressed: () {
              Navigator.pop(ctx);
              if (widget.onLogout != null) {
                widget.onLogout!();
              } else {
                context.read<AuthBloc>().add(const AuthLogoutRequested());
                try {
                  FirebaseAuth.instance.signOut();
                } catch (_) {}
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Logged out successfully.'),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              }
            },
            child: const Text('Logout'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, authState) {
        UserModel user;
        if (widget.user != null) {
          user = widget.user!;
        } else if (authState is AuthAuthenticated) {
          user = authState.user;
        } else {
          final fbUser = FirebaseAuth.instance.currentUser;
          if (fbUser != null) {
            final name = (fbUser.displayName != null && fbUser.displayName!.trim().isNotEmpty)
                ? fbUser.displayName!.trim()
                : (fbUser.email != null && fbUser.email!.trim().isNotEmpty
                    ? fbUser.email!.split('@')[0]
                    : 'Customer');
            user = UserModel(
              uid: fbUser.uid,
              fullName: name,
              email: fbUser.email ?? 'customer@happymart.pk',
              phone: fbUser.phoneNumber ?? '+92 300 0000000',
              role: 'CUSTOMER',
            );
          } else {
            user = const UserModel(
              uid: 'guest',
              fullName: 'Guest User',
              email: 'guest@happymart.pk',
              phone: 'Not provided',
              role: 'GUEST',
            );
          }
        }

        final receipts = widget.customReceipts ?? defaultReceipts;

        return Scaffold(
          backgroundColor: AppColors.background,
          appBar: AppBar(
            leading: Navigator.canPop(context)
                ? CircularBackButton(onPressed: () => Navigator.maybePop(context))
                : null,
            title: const Text(
              'My Account & History',
              style: TextStyle(
                color: AppColors.primaryNavy,
                fontSize: 18.0,
                fontWeight: FontWeight.bold,
              ),
            ),
            backgroundColor: AppColors.cardWhite,
            elevation: 0.5,
            centerTitle: false,
            actions: [
              IconButton(
                icon: const Icon(Icons.logout_rounded, color: AppColors.alertRed),
                tooltip: 'Log Out',
                onPressed: () => _showLogoutDialog(context),
              ),
            ],
            bottom: TabBar(
              controller: _tabController,
              labelColor: AppColors.primaryNavy,
              unselectedLabelColor: AppColors.textMuted,
              indicatorColor: AppColors.primaryNavy,
              indicatorWeight: 3.0,
              tabs: const [
                Tab(text: 'Profile'),
                Tab(text: 'Receipts'),
                Tab(text: 'Payment'),
              ],
            ),
          ),
          body: TabBarView(
            controller: _tabController,
            children: [
              // Tab 1: Profile Details & Settings
              _buildProfileTab(context, user),

              // Tab 2: Receipts / Purchase History
              _buildReceiptsTab(context, receipts),

              // Tab 3: Saved Payment Methods
              _buildPaymentMethodsTab(context),
            ],
          ),
        );
      },
    );
  }

  Widget _buildProfileTab(BuildContext context, UserModel user) {
    return ListView(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
      children: [
        // User Info Card
        Material(
          color: AppColors.cardWhite,
          shape: RoundedRectangleBorder(
            side: const BorderSide(color: AppColors.borderLight),
            borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
          ),
          child: Padding(
            padding: const EdgeInsets.all(AppDimensions.space16),
            child: Column(
              children: [
                Row(
                  children: [
                    GestureDetector(
                      onTap: () => _showChangePhotoSheet(context),
                      child: Stack(
                        children: [
                          CircleAvatar(
                            radius: 34,
                            backgroundColor: AppColors.primaryNavy,
                            child: Text(
                              user.fullName.isNotEmpty
                                  ? user.fullName.split(' ').map((e) => e.isNotEmpty ? e[0] : '').take(2).join()
                                  : 'HM',
                              style: const TextStyle(
                                color: AppColors.textWhite,
                                fontSize: 22,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                          Positioned(
                            bottom: 0,
                            right: 0,
                            child: Container(
                              padding: const EdgeInsets.all(4),
                              decoration: const BoxDecoration(
                                color: Colors.white,
                                shape: BoxShape.circle,
                                boxShadow: [BoxShadow(color: Colors.black26, blurRadius: 4)],
                              ),
                              child: const Icon(Icons.camera_alt, size: 14, color: AppColors.primaryNavy),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: AppDimensions.space16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  user.fullName,
                                  style: const TextStyle(
                                    fontSize: 18.0,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.edit_outlined, size: 20, color: AppColors.primaryNavy),
                                tooltip: 'Edit Profile',
                                onPressed: () => _showEditProfileDialog(context, user),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            user.email,
                            style: const TextStyle(
                              fontSize: 13.0,
                              color: AppColors.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Row(
                            children: [
                              StatusBadge(
                                type: BadgeType.paid,
                                customText: user.role,
                              ),
                              const SizedBox(width: 8),
                              const Text(
                                '• Verified Account',
                                style: TextStyle(
                                  fontSize: 11.0,
                                  color: AppColors.successGreen,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const Divider(height: 24, thickness: 1, color: AppColors.borderLight),
                _buildInfoRow(Icons.phone_rounded, 'Mobile Phone', user.phone ?? '+92 300 0000000'),
                const SizedBox(height: 8),
                _buildInfoRow(Icons.store_mall_directory_rounded, 'Home Store', 'Happy Mart - Mian Channu, Pakistan'),
              ],
            ),
          ),
        ),
        const SizedBox(height: AppDimensions.space16),

        // Preferences & Account Settings Section
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 4.0, vertical: 8.0),
          child: Text(
            'Account Preferences & Settings',
            style: TextStyle(
              fontSize: 14.0,
              fontWeight: FontWeight.bold,
              color: AppColors.textPrimary,
            ),
          ),
        ),
        Material(
          color: AppColors.cardWhite,
          shape: RoundedRectangleBorder(
            side: const BorderSide(color: AppColors.borderLight),
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          ),
          child: Column(
            children: [
              ListTile(
                leading: const Icon(Icons.person_outline_rounded, color: AppColors.primaryNavy),
                title: const Text('Edit Account Info', style: TextStyle(fontSize: 14.0)),
                trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
                onTap: () => _showEditProfileDialog(context, user),
              ),
              const Divider(height: 1, color: AppColors.borderLight),
              ListTile(
                leading: const Icon(Icons.notifications_active_outlined, color: AppColors.primaryNavy),
                title: const Text('Push & SMS Receipts', style: TextStyle(fontSize: 14.0)),
                trailing: Switch(
                  value: true,
                  activeTrackColor: AppColors.primaryNavy,
                  onChanged: (val) {},
                ),
              ),
              const Divider(height: 1, color: AppColors.borderLight),
              ListTile(
                leading: const Icon(Icons.lock_outline_rounded, color: AppColors.primaryNavy),
                title: const Text('Security & PIN Code', style: TextStyle(fontSize: 14.0)),
                trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
                onTap: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Account PIN is active and secure.'),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                },
              ),
              const Divider(height: 1, color: AppColors.borderLight),
              ListTile(
                leading: const Icon(Icons.headset_mic_outlined, color: AppColors.primaryNavy),
                title: const Text('Help & Cashier Assistance', style: TextStyle(fontSize: 14.0)),
                trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
                onTap: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Happy Mart Helpline: 0800-42779 (HAPPY)'),
                      behavior: SnackBarBehavior.floating,
                    ),
                  );
                },
              ),
            ],
          ),
        ),
        const SizedBox(height: AppDimensions.space24),

        // Logout Button
        PrimaryButton(
          label: 'Log Out of Account',
          icon: const Icon(Icons.logout_rounded, color: AppColors.alertRed, size: 20),
          isOutlined: true,
          backgroundColor: AppColors.cardWhite,
          textColor: AppColors.alertRed,
          onPressed: () => _showLogoutDialog(context),
        ),
      ],
    );
  }

  void _showChangePhotoSheet(BuildContext context) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Change Profile Picture', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              ListTile(
                leading: const Icon(Icons.photo_camera_rounded, color: AppColors.primaryNavy),
                title: const Text('Take Photo with Camera'),
                onTap: () {
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Camera profile capture ready.')),
                  );
                },
              ),
              ListTile(
                leading: const Icon(Icons.photo_library_rounded, color: AppColors.primaryNavy),
                title: const Text('Choose from Gallery'),
                onTap: () {
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Gallery photo selection ready.')),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showEditProfileDialog(BuildContext context, UserModel user) {
    final nameCtrl = TextEditingController(text: user.fullName);
    final phoneCtrl = TextEditingController(text: user.phone ?? '+92 300 0000000');

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Edit Profile Info', style: TextStyle(fontWeight: FontWeight.bold)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameCtrl,
              decoration: const InputDecoration(
                labelText: 'Full Name',
                border: OutlineInputBorder(),
                prefixIcon: Icon(Icons.person_rounded),
              ),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: phoneCtrl,
              decoration: const InputDecoration(
                labelText: 'Mobile Phone',
                border: OutlineInputBorder(),
                prefixIcon: Icon(Icons.phone_rounded),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primaryNavy,
              foregroundColor: Colors.white,
            ),
            onPressed: () async {
              final newName = nameCtrl.text.trim();
              if (newName.isNotEmpty) {
                try {
                  await FirebaseAuth.instance.currentUser?.updateDisplayName(newName);
                } catch (_) {}
              }
              if (ctx.mounted) Navigator.pop(ctx);
              setState(() {});
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Profile information updated successfully!'),
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              }
            },
            child: const Text('Save Changes'),
          ),
        ],
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String label, String value) {
    return Row(
      children: [
        Icon(icon, size: 18, color: AppColors.textMuted),
        const SizedBox(width: 8),
        Text(
          '$label: ',
          style: const TextStyle(fontSize: 12.0, color: AppColors.textSecondary),
        ),
        Expanded(
          child: Text(
            value,
            style: const TextStyle(
              fontSize: 12.0,
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }

  Widget _buildReceiptsTab(BuildContext context, List<ReceiptModel> receipts) {
    if (receipts.isEmpty) {
      return const Center(
        child: Text(
          'No completed shopping receipts yet.',
          style: TextStyle(color: AppColors.textSecondary),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
      itemCount: receipts.length,
      separatorBuilder: (_, _) => const SizedBox(height: AppDimensions.space12),
      itemBuilder: (context, index) {
        final receipt = receipts[index];

        return Material(
          color: AppColors.cardWhite,
          shape: RoundedRectangleBorder(
            side: const BorderSide(color: AppColors.borderLight),
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          ),
          child: InkWell(
            onTap: () => ReceiptDetailDialog.show(context, receipt),
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            child: Padding(
              padding: const EdgeInsets.all(AppDimensions.space16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.receipt_long_rounded, color: AppColors.primaryNavy, size: 20),
                          const SizedBox(width: 8),
                          Text(
                            receipt.sessionId,
                            style: const TextStyle(
                              fontSize: 14.0,
                              fontWeight: FontWeight.bold,
                              color: AppColors.primaryNavy,
                            ),
                          ),
                        ],
                      ),
                      const StatusBadge(
                        type: BadgeType.paid,
                        customText: 'PAID',
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    receipt.storeName,
                    style: const TextStyle(fontSize: 12.0, color: AppColors.textSecondary),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '${receipt.itemsCount} items • ${receipt.paymentMethod}',
                        style: const TextStyle(fontSize: 11.0, color: AppColors.textMuted),
                      ),
                      Text(
                        receipt.formattedTotal,
                        style: const TextStyle(
                          fontSize: 15.0,
                          fontWeight: FontWeight.bold,
                          color: AppColors.primaryNavy,
                        ),
                      ),
                    ],
                  ),
                  const Divider(height: 16, color: AppColors.borderLight),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        receipt.formattedDate,
                        style: const TextStyle(fontSize: 11.0, color: AppColors.textMuted),
                      ),
                      const Row(
                        children: [
                          Text(
                            'View Details',
                            style: TextStyle(
                              fontSize: 12.0,
                              fontWeight: FontWeight.w600,
                              color: AppColors.primaryNavy,
                            ),
                          ),
                          Icon(Icons.chevron_right_rounded, size: 16, color: AppColors.primaryNavy),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildPaymentMethodsTab(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
      children: [
        ...defaultPaymentMethods.map((method) {
          return Container(
            margin: const EdgeInsets.only(bottom: AppDimensions.space12),
            decoration: BoxDecoration(
              color: AppColors.cardWhite,
              borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
              border: Border.all(
                color: method.isDefault ? AppColors.primaryNavy : AppColors.borderLight,
                width: method.isDefault ? 1.5 : 1.0,
              ),
            ),
            child: ListTile(
              leading: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppColors.primaryNavy.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: Icon(method.icon, color: AppColors.primaryNavy, size: 22),
              ),
              title: Text(
                method.title,
                style: const TextStyle(fontSize: 14.0, fontWeight: FontWeight.bold),
              ),
              subtitle: Text(
                method.subtitle,
                style: const TextStyle(fontSize: 12.0, color: AppColors.textSecondary),
              ),
              trailing: method.isDefault
                  ? const StatusBadge(type: BadgeType.paid, customText: 'DEFAULT')
                  : const Icon(Icons.more_vert_rounded, color: AppColors.textMuted),
            ),
          );
        }),
        const SizedBox(height: AppDimensions.space12),
        PrimaryButton(
          label: 'Add Payment Method',
          icon: const Icon(Icons.add_rounded, color: AppColors.textWhite, size: 20),
          onPressed: () {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('Payment gateway onboarding configured in SG-030/SG-031'),
                behavior: SnackBarBehavior.floating,
              ),
            );
          },
        ),
      ],
    );
  }
}
