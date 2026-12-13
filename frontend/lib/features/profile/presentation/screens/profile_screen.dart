import '../../../auth/presentation/screens/forgot_password_screen.dart';
import 'dart:async';
import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:image_picker/image_picker.dart';
import '../../../../core/checkout_api.dart';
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
import '../../../../core/widgets/session_title.dart';

/// Customer Profile & Purchase History View (SG-017 / Profile.png)
class ProfileScreen extends StatefulWidget {
  final UserModel? user;
  final List<ReceiptModel>? customReceipts;
  final VoidCallback? onLogout;
  final Future<void> Function(Map<String, dynamic> fields)? onSaveProfile;
  final Future<void> Function(ReceiptModel receipt)? onDeleteReceipt;
  final String? activeSessionId;

  const ProfileScreen({
    super.key,
    this.user,
    this.customReceipts,
    this.onLogout,
    this.onSaveProfile,
    this.onDeleteReceipt,
    this.activeSessionId,
  });

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  DocumentReference<Map<String, dynamic>>? _profile;
  Stream<DocumentSnapshot<Map<String, dynamic>>>? _profileUpdates;
  Stream<QuerySnapshot<Map<String, dynamic>>>? _history;

  String? _overrideName;
  String? _overridePhone;
  String? _overrideHomeStore;
  String? _overridePhoto;
  bool _photoRemoved = false;
  final Set<String> _deletedSessionIds = <String>{};
  StreamSubscription<DocumentSnapshot<Map<String, dynamic>>>? _hiddenSub;

  String? _streamsUid;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    final account = Firebase.apps.isEmpty ? null : FirebaseAuth.instance.currentUser;
    if (account != null) {
      _ensureStreams(account.uid);
    }
  }

  void _ensureStreams(String uid) {
    if (uid.isEmpty || uid == 'guest' || _streamsUid == uid || Firebase.apps.isEmpty) return;
    _streamsUid = uid;
    _profile = FirebaseFirestore.instance.collection('users').doc(uid);
    _profileUpdates = _profile!.snapshots().asBroadcastStream();
    _hiddenSub?.cancel();
    _hiddenSub = _profileUpdates!.listen((snap) {
      final raw = snap.data()?['hidden_session_ids'];
      if (raw is List && mounted) {
        final ids = raw.whereType<String>().toSet();
        if (ids.isNotEmpty) {
          setState(() => _deletedSessionIds.addAll(ids));
        }
      }
    }, onError: (_) {});
    // Avoid composite index requirement by sorting client-side in build().
    _history = FirebaseFirestore.instance
        .collection('shopping_sessions')
        .where('customer_uid', isEqualTo: uid)
        .snapshots();
  }

  @override
  void dispose() {
    _hiddenSub?.cancel();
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

        _ensureStreams(user.uid);



        return Scaffold(
          backgroundColor: AppColors.background,
          appBar: AppBar(
            leading: Navigator.canPop(context)
                ? CircularBackButton(onPressed: () => Navigator.maybePop(context))
                : null,
            title: SessionTitle(
              title: 'My Account & History',
              sessionId: widget.activeSessionId,
              titleColor: AppColors.primaryNavy,
              sessionColor: AppColors.successGreen,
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
                  final resolvedUser = user.copyWith(
                    fullName: _overrideName ?? (data?['full_name'] as String?),
                    phone: _overridePhone ?? (data?['phone'] as String?),
                  );
                  final resolvedPhoto = _photoRemoved
                      ? null
                      : (_overridePhoto ?? (data?['profile_photo'] as String?));
                  final resolvedStore = _overrideHomeStore ??
                      (data?['home_store'] as String?) ??
                      'Happy Mart - Mian Channu, Pakistan';
                  return _buildProfileTab(
                    context,
                    resolvedUser,
                    photo: resolvedPhoto,
                    homeStore: resolvedStore,
                  );
                }),
              if (widget.customReceipts != null) _buildReceiptsTab(context, widget.customReceipts!)
              else if (_history == null) const Center(child: Text('No shopping sessions yet.', style: TextStyle(color: AppColors.textSecondary)))
              else StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
                stream: _history,
                builder: (context, snap) {
                  if (snap.hasError) return const Center(child: Text('Could not load your session history.'));
                  if (snap.connectionState == ConnectionState.waiting) return const Center(child: CircularProgressIndicator());
                  final receipts = (snap.data?.docs ?? []).where((doc) {
                    final data = doc.data();
                    return data['hidden_from_history'] != true &&
                        !_deletedSessionIds.contains(doc.id);
                  }).map((doc) {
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

  MemoryImage? _decodePhoto(String? photo) {
    if (photo == null || photo.isEmpty) return null;
    try {
      return MemoryImage(base64Decode(photo));
    } catch (_) {
      return null;
    }
  }

  Widget _buildProfileTab(
    BuildContext context,
    UserModel user, {
    String? photo,
    String homeStore = 'Happy Mart - Mian Channu, Pakistan',
  }) {
    final avatarImage = _decodePhoto(photo);
    final phoneDisplay = (user.phone != null && user.phone!.trim().isNotEmpty)
        ? user.phone!.trim()
        : 'Not added yet';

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
                      onTap: () => _showPhotoOptions(user, hasPhoto: avatarImage != null),
                      child: Stack(
                        children: [
                          CircleAvatar(
                            radius: 34,
                            backgroundColor: AppColors.primaryNavy,
                            backgroundImage: avatarImage,
                            child: avatarImage != null ? null : Text(
                              user.fullName.isNotEmpty
                                  ? user.fullName.split(' ').where((e) => e.isNotEmpty).map((e) => e[0]).take(2).join().toUpperCase()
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
                                onPressed: () => _showEditProfileDialog(context, user, homeStore: homeStore),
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
                _buildInfoRow(Icons.phone_rounded, 'Mobile Phone', phoneDisplay),
                const SizedBox(height: 8),
                _buildInfoRow(Icons.store_mall_directory_rounded, 'Home Store', homeStore),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    key: const Key('edit_profile_button'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.primaryNavy,
                      side: const BorderSide(color: AppColors.primaryNavy),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    onPressed: () => _showEditProfileDialog(context, user, homeStore: homeStore),
                    icon: const Icon(Icons.edit_outlined, size: 18),
                    label: const Text('Edit Profile Info', style: TextStyle(fontWeight: FontWeight.w600)),
                  ),
                ),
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
                subtitle: const Text('Update name, phone number & home store', style: TextStyle(fontSize: 12.0)),
                trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
                onTap: () => _showEditProfileDialog(context, user, homeStore: homeStore),
              ),
              const Divider(height: 1, color: AppColors.borderLight),
              ListTile(
                leading: const Icon(Icons.photo_library_outlined, color: AppColors.primaryNavy),
                title: const Text('Change profile picture', style: TextStyle(fontSize: 14.0)),
                trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
                onTap: () => _showPhotoOptions(user, hasPhoto: avatarImage != null),
              ),
              const Divider(height: 1, color: AppColors.borderLight),
              ListTile(
                leading: const Icon(Icons.history_rounded, color: AppColors.primaryNavy),
                title: const Text('View past shopping sessions', style: TextStyle(fontSize: 14.0)),
                trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
                onTap: () => _tabController.animateTo(1),
              ),
              const Divider(height: 1, color: AppColors.borderLight),
              ListTile(
                leading: const Icon(Icons.lock_outline, color: AppColors.primaryNavy),
                title: const Text('Reset password', style: TextStyle(fontSize: 14.0)),
                trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
                onTap: () => Navigator.push(context, MaterialPageRoute(
                  builder: (_) => ForgotPasswordScreen(initialEmail: user.email),
                )),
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

  void _message(String text) {
    if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> _saveFields(UserModel user, Map<String, dynamic> fields) async {
    if (widget.onSaveProfile != null) {
      await widget.onSaveProfile!(fields);
      return;
    }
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

  void _showPhotoOptions(UserModel user, {required bool hasPhoto}) {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_library_outlined, color: AppColors.primaryNavy),
              title: const Text('Choose from Gallery'),
              onTap: () {
                Navigator.pop(ctx);
                _changePhoto(user, ImageSource.gallery);
              },
            ),
            ListTile(
              leading: const Icon(Icons.camera_alt_outlined, color: AppColors.primaryNavy),
              title: const Text('Take a Photo'),
              onTap: () {
                Navigator.pop(ctx);
                _changePhoto(user, ImageSource.camera);
              },
            ),
            if (hasPhoto)
              ListTile(
                leading: const Icon(Icons.delete_outline, color: AppColors.alertRed),
                title: const Text('Remove Photo', style: TextStyle(color: AppColors.alertRed)),
                onTap: () async {
                  Navigator.pop(ctx);
                  try {
                    await _saveFields(user, {'profile_photo': null});
                    if (mounted) {
                      setState(() {
                        _overridePhoto = null;
                        _photoRemoved = true;
                      });
                    }
                    _message('Profile picture removed.');
                  } catch (_) {
                    _message('Could not remove the profile picture.');
                  }
                },
              ),
          ],
        ),
      ),
    );
  }

  Future<void> _changePhoto(UserModel user, ImageSource source) async {
    try {
      final image = await ImagePicker().pickImage(
        source: source,
        maxWidth: 320,
        maxHeight: 320,
        imageQuality: 75,
      );
      if (image == null) return;
      final bytes = await image.readAsBytes();
      if (bytes.length > 300000) {
        _message('Choose a smaller picture.');
        return;
      }
      final encoded = base64Encode(bytes);
      await _saveFields(user, {'profile_photo': encoded});
      if (mounted) {
        setState(() {
          _overridePhoto = encoded;
          _photoRemoved = false;
        });
      }
      _message('Profile picture updated.');
    } catch (_) {
      _message('Could not save the profile picture. Please try again.');
    }
  }

  Future<void> _showEditProfileDialog(
    BuildContext context,
    UserModel user, {
    required String homeStore,
  }) {
    return showDialog(
      context: context,
      builder: (_) => _EditProfileDialog(
        user: user,
        homeStore: homeStore,
        onSave: (newName, newPhone, newStore) async {
          await _saveFields(user, {
            'full_name': newName,
            'phone': newPhone,
            'home_store': newStore,
          });
          if (Firebase.apps.isNotEmpty) {
            final fbUser = FirebaseAuth.instance.currentUser;
            if (fbUser != null) {
              await fbUser.updateDisplayName(newName);
              await fbUser.getIdToken(true);
            }
          }
          if (mounted) {
            setState(() {
              _overrideName = newName;
              _overridePhone = newPhone;
              _overrideHomeStore = newStore;
            });
          }
          _message('Profile updated.');
        },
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

  Future<void> _confirmDeleteReceipt(BuildContext context, ReceiptModel receipt) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        ),
        title: const Text('Delete Session History'),
        content: Text('Remove ${receipt.sessionId} from your session history?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.alertRed,
              foregroundColor: AppColors.textWhite,
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      if (widget.onDeleteReceipt != null) {
        await widget.onDeleteReceipt!(receipt);
      } else {
        try {
          await CheckoutApi().request('DELETE', '/sessions/${receipt.sessionId}/history');
        } catch (_) {
          if (_profile != null) {
            await _profile!.set(
              {'hidden_session_ids': FieldValue.arrayUnion([receipt.sessionId])},
              SetOptions(merge: true),
            );
          } else {
            rethrow;
          }
        }
      }
      if (!mounted) return;
      setState(() => _deletedSessionIds.add(receipt.sessionId));
      _message('Session ${receipt.sessionId} deleted from history.');
    } catch (e) {
      if (mounted) _message('Could not delete session: $e');
    }
  }

  Widget _buildReceiptsTab(BuildContext context, List<ReceiptModel> receipts) {
    final visible = receipts.where((r) => !_deletedSessionIds.contains(r.sessionId)).toList();
    if (visible.isEmpty) {
      return const Center(
        child: Text(
          'No shopping sessions yet.',
          style: TextStyle(color: AppColors.textSecondary),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.all(AppDimensions.paddingMedium),
      itemCount: visible.length,
      separatorBuilder: (_, _) => const SizedBox(height: AppDimensions.space12),
      itemBuilder: (context, index) {
        final receipt = visible[index];

        return Material(
          color: AppColors.cardWhite,
          shape: RoundedRectangleBorder(
            side: const BorderSide(color: AppColors.borderLight),
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
          ),
          child: InkWell(
            onTap: () => ReceiptDetailDialog.show(context, receipt),
            onLongPress: () => _confirmDeleteReceipt(context, receipt),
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

class _EditProfileDialog extends StatefulWidget {
  final UserModel user;
  final String homeStore;
  final Future<void> Function(String name, String phone, String store) onSave;

  const _EditProfileDialog({
    required this.user,
    required this.homeStore,
    required this.onSave,
  });

  @override
  State<_EditProfileDialog> createState() => _EditProfileDialogState();
}

class _EditProfileDialogState extends State<_EditProfileDialog> {
  late final TextEditingController _nameCtrl;
  late final TextEditingController _phoneCtrl;
  late final TextEditingController _storeCtrl;
  String? _inlineError;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _nameCtrl = TextEditingController(text: widget.user.fullName);
    _phoneCtrl = TextEditingController(text: widget.user.phone ?? '');
    _storeCtrl = TextEditingController(text: widget.homeStore);
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _storeCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final newName = _nameCtrl.text.trim();
    final newPhone = _phoneCtrl.text.trim();
    final newStore = _storeCtrl.text.trim().isEmpty
        ? 'Happy Mart - Mian Channu, Pakistan'
        : _storeCtrl.text.trim();
    if (newName.isEmpty) {
      setState(() => _inlineError = 'Full name is required.');
      return;
    }
    setState(() {
      _saving = true;
      _inlineError = null;
    });
    try {
      await widget.onSave(newName, newPhone, newStore);
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) {
        setState(() {
          _saving = false;
          _inlineError = 'Could not save profile: $e';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      title: const Text('Edit Profile Info', style: TextStyle(fontWeight: FontWeight.bold)),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              key: const Key('edit_full_name_field'),
              controller: _nameCtrl,
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(
                labelText: 'Full Name',
                border: OutlineInputBorder(),
                prefixIcon: Icon(Icons.person_rounded),
              ),
            ),
            const SizedBox(height: 14),
            TextField(
              key: const Key('edit_phone_field'),
              controller: _phoneCtrl,
              keyboardType: TextInputType.phone,
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(
                labelText: 'Mobile Phone',
                hintText: 'e.g. 03001234567',
                border: OutlineInputBorder(),
                prefixIcon: Icon(Icons.phone_rounded),
              ),
            ),
            const SizedBox(height: 14),
            TextField(
              key: const Key('edit_home_store_field'),
              controller: _storeCtrl,
              decoration: const InputDecoration(
                labelText: 'Home Store',
                border: OutlineInputBorder(),
                prefixIcon: Icon(Icons.store_mall_directory_rounded),
              ),
            ),
            if (_inlineError != null) ...[
              const SizedBox(height: 12),
              Text(
                _inlineError!,
                style: const TextStyle(color: AppColors.alertRed, fontSize: 12.5),
              ),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: _saving ? null : () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        ElevatedButton(
          key: const Key('save_profile_button'),
          style: ElevatedButton.styleFrom(
            backgroundColor: AppColors.primaryNavy,
            foregroundColor: Colors.white,
          ),
          onPressed: _saving ? null : _submit,
          child: _saving
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : const Text('Save Changes'),
        ),
      ],
    );
  }
}
