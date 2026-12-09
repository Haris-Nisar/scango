import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:image_picker/image_picker.dart';
import '../../../session/data/models/session_model.dart';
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

  DocumentReference<Map<String, dynamic>>? _profile;
  Stream<DocumentSnapshot<Map<String, dynamic>>>? _profileUpdates;
  Stream<QuerySnapshot<Map<String, dynamic>>>? _history;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    final account = Firebase.apps.isEmpty ? null : FirebaseAuth.instance.currentUser;
    if (account != null) {
      _profile = FirebaseFirestore.instance.collection('users').doc(account.uid);
      _profileUpdates = _profile!.snapshots();
      _history = FirebaseFirestore.instance.collection('shopping_sessions')
          .where('customer_uid', isEqualTo: account.uid).snapshots();
    }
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
          final fbUser = Firebase.apps.isEmpty ? null : FirebaseAuth.instance.currentUser;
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
              phone: fbUser.phoneNumber,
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
                Tab(text: 'Session history'),
              ],
            ),
          ),
          body: TabBarView(
            controller: _tabController,
            children: [
              // Tab 1: Profile Details & Settings
              StreamBuilder<DocumentSnapshot<Map<String, dynamic>>>(
                stream: _profileUpdates,
                builder: (context, snap) {
                  final data = snap.data?.data();
                  return _buildProfileTab(context, user.copyWith(
                    fullName: data?['full_name'] as String?, phone: data?['phone'] as String?),
                    photo: data?['profile_photo'] as String?);
                }),
              if (widget.customReceipts != null) _buildReceiptsTab(context, widget.customReceipts!)
              else StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
                stream: _history,
                builder: (context, snap) {
                  if (snap.hasError) return const Center(child: Text('Could not load your session history.'));
                  if (snap.connectionState == ConnectionState.waiting) return const Center(child: CircularProgressIndicator());
                  final receipts = (snap.data?.docs ?? []).map((doc) {
                    final data = doc.data();
                    final session = SessionModel.fromJson(data);
                    return ReceiptModel(sessionId: doc.id, storeName: 'Happy Mart', itemsCount: session.itemCount,
                      subtotal: session.subtotal, gst: session.taxAmount, totalAmount: session.totalAmount,
                      paymentMethod: (data['payment_method'] ?? 'Awaiting payment').toString(),
                      paymentStatus: session.status, timestamp: session.startTime ?? session.createdAt ?? DateTime(1970),
                      items: session.items.map((i) => ReceiptLineItem(name: i.name, quantity: i.quantity,
                        unitPrice: i.unitPrice, totalPrice: i.totalPrice)).toList());
                  }).toList()..sort((a,b) => b.timestamp.compareTo(a.timestamp));
                  return _buildReceiptsTab(context, receipts);
                }),
            ],
          ),
        );
      },
    );
  }

  Widget _buildProfileTab(BuildContext context, UserModel user, {String? photo}) {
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
                      onTap: () => _changePhoto(user),
                      child: Stack(
                        children: [
                          CircleAvatar(
                            radius: 34,
                            backgroundColor: AppColors.primaryNavy,
                            backgroundImage: photo == null ? null : MemoryImage(base64Decode(photo)),
                            child: photo != null ? null : Text(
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
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const Divider(height: 24, thickness: 1, color: AppColors.borderLight),
                _buildInfoRow(Icons.phone_rounded, 'Mobile Phone', user.phone ?? ''),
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
              ListTile(leading: const Icon(Icons.photo_library_outlined), title: const Text('Change profile picture'),
                onTap: () => _changePhoto(user)),
              ListTile(leading: const Icon(Icons.lock_outline), title: const Text('Send password reset email'),
                onTap: () async {
                  try {
                    await FirebaseAuth.instance.sendPasswordResetEmail(email: user.email);
                    _message('Check your email for a password reset link.');
                  } catch (_) { _message('Could not send the reset email.'); }
                }),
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

  void _message(String text) {
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> _saveFields(UserModel user, Map<String, dynamic> fields) async {
    final ref = _profile;
    if (ref == null || ref.id != user.uid) throw StateError('Sign in to edit your profile.');
    await FirebaseFirestore.instance.runTransaction((tx) async {
      final snapshot = await tx.get(ref);
      if (snapshot.exists) {
        tx.update(ref, fields);
      } else {
        tx.set(ref, {'uid': user.uid, 'email': user.email, 'role': 'CUSTOMER', 'full_name': user.fullName, ...fields});
      }
    });
  }

  Future<void> _changePhoto(UserModel user) async {
    try {
      final image = await ImagePicker().pickImage(source: ImageSource.gallery,
          maxWidth: 320, maxHeight: 320, imageQuality: 75);
      if (image == null) return;
      final bytes = await image.readAsBytes();
      if (bytes.length > 300000) { _message('Choose a smaller picture.'); return; }
      await _saveFields(user, {'profile_photo': base64Encode(bytes)});
      _message('Profile picture updated.');
    } catch (_) { _message('Could not save the profile picture. Please try again.'); }
  }

  void _showEditProfileDialog(BuildContext context, UserModel user) {
    final nameCtrl = TextEditingController(text: user.fullName);
    final phoneCtrl = TextEditingController(text: user.phone ?? '');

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
              if (newName.isEmpty) { _message('Enter your name.'); return; }
              try {
                await _saveFields(user, {'full_name': newName, 'phone': phoneCtrl.text.trim()});
                await FirebaseAuth.instance.currentUser?.updateDisplayName(newName);
                await FirebaseAuth.instance.currentUser?.getIdToken(true);
                if (ctx.mounted) Navigator.pop(ctx);
                _message('Profile updated.');
              } catch (_) { _message('Could not finish saving your profile. Please try again.'); }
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
          'No shopping sessions yet.',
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
                      StatusBadge(
                        type: receipt.paymentStatus == 'PAID' || receipt.paymentStatus == 'EXIT_CLEARED' ? BadgeType.paid : BadgeType.pending,
                        customText: receipt.paymentStatus,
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
                        '${receipt.itemsCount} items - ${receipt.paymentMethod}',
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

}
