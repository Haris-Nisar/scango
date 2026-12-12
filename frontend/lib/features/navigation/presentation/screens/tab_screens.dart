import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../catalog/data/services/online_cart_service.dart';
import '../../../../core/widgets/session_title.dart';

/// Messages and Store Alerts Destination Screen (Index 1)
class MessagesTabScreen extends StatelessWidget {
  final String? activeSessionId;

  const MessagesTabScreen({super.key, this.activeSessionId});

  @override
  Widget build(BuildContext context) {
    final notifications = [
      {
        'title': 'Weekend Super Saver!',
        'body': 'Get 15% instant cashback on Shan Masala & Dalda Cooking Oils.',
        'time': '10 mins ago',
        'icon': Icons.local_offer_rounded,
        'unread': true,
      },
      {
        'title': 'Queue-Free Shopping Live',
        'body': 'Self-checkout lanes are now open at Scan&Go Islamabad Sector F-7.',
        'time': '2 hours ago',
        'icon': Icons.bolt_rounded,
        'unread': true,
      },
      {
        'title': 'Welcome to Scan&Go',
        'body': 'Start your first digital shopping session by tapping the scan button below.',
        'time': 'Yesterday',
        'icon': Icons.shopping_bag_outlined,
        'unread': false,
      },
    ];

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: SessionTitle(
          title: 'Notifications & Messages',
          sessionId: activeSessionId,
          titleColor: AppColors.primaryNavy,
          sessionColor: AppColors.successGreen,
        ),
        backgroundColor: AppColors.cardWhite,
        elevation: 0.5,
        centerTitle: false,
      ),
      body: ListView.separated(
        padding: const EdgeInsets.all(AppDimensions.paddingMedium),
        itemCount: notifications.length,
        separatorBuilder: (context, index) => const SizedBox(height: AppDimensions.space12),
        itemBuilder: (context, index) {
          final item = notifications[index];
          final isUnread = item['unread'] as bool;

          return Container(
            padding: const EdgeInsets.all(AppDimensions.space16),
            decoration: BoxDecoration(
              color: AppColors.cardWhite,
              borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
              border: Border.all(
                color: isUnread ? AppColors.primaryNavy.withValues(alpha: 0.3) : AppColors.borderLight,
                width: 1.0,
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.03),
                  blurRadius: 6.0,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.all(AppDimensions.space8),
                  decoration: BoxDecoration(
                    color: isUnread
                        ? AppColors.primaryNavy.withValues(alpha: 0.1)
                        : AppColors.surfaceLight,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    item['icon'] as IconData,
                    color: isUnread ? AppColors.primaryNavy : AppColors.textSecondary,
                    size: 22,
                  ),
                ),
                const SizedBox(width: AppDimensions.space12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              item['title'] as String,
                              style: TextStyle(
                                fontSize: 14.0,
                                fontWeight: isUnread ? FontWeight.bold : FontWeight.w600,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ),
                          Text(
                            item['time'] as String,
                            style: const TextStyle(
                              fontSize: 11.0,
                              color: AppColors.textMuted,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: AppDimensions.space4),
                      Text(
                        item['body'] as String,
                        style: const TextStyle(
                          fontSize: 12.0,
                          color: AppColors.textSecondary,
                          height: 1.3,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

/// Cart Tab Destination Screen (Index 3) - Dedicated Online Shopping Cart
class CartTabScreen extends StatelessWidget {
  final VoidCallback? onStartSessionTap;
  final VoidCallback? onBrowseCatalogTap;

  const CartTabScreen({
    super.key,
    this.onStartSessionTap,
    this.onBrowseCatalogTap,
  });

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: OnlineCartService(),
      builder: (context, _) {
        final onlineCart = OnlineCartService();
        final hasItems = onlineCart.items.isNotEmpty;

        return Scaffold(
          backgroundColor: AppColors.background,
          appBar: AppBar(
            title: const Text(
              'Online Shopping Cart',
              style: TextStyle(
                color: Colors.white,
                fontSize: 18.0,
                fontWeight: FontWeight.bold,
              ),
            ),
            backgroundColor: const Color(0xFF1A3D63),
            elevation: 0,
            centerTitle: true,
            actions: [
              if (hasItems)
                TextButton(
                  onPressed: () => onlineCart.clear(),
                  child: const Text('Clear', style: TextStyle(color: Colors.white70)),
                ),
            ],
          ),
          body: hasItems
              ? Column(
                  children: [
                    Expanded(
                      child: ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: onlineCart.items.length,
                        separatorBuilder: (context, index) => const SizedBox(height: 10),
                        itemBuilder: (context, index) {
                          final item = onlineCart.items[index];
                          return Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: Colors.grey.shade200),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.03),
                                  blurRadius: 4,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: Row(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(8),
                                  child: Image.network(
                                    item.product.imageUrl,
                                    width: 50,
                                    height: 50,
                                    fit: BoxFit.cover,
                                    errorBuilder: (context, error, stackTrace) => Container(
                                      width: 50,
                                      height: 50,
                                      color: Colors.grey.shade100,
                                      child: const Icon(Icons.shopping_bag_outlined, color: Color(0xFF1A3D63)),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        item.product.name,
                                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        'PKR ${item.product.price.toStringAsFixed(0)} each',
                                        style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                                      ),
                                    ],
                                  ),
                                ),
                                Row(
                                  children: [
                                    IconButton(
                                      icon: const Icon(Icons.remove_circle_outline, size: 20),
                                      onPressed: () => onlineCart.updateQuantity(item.product.id, item.quantity - 1),
                                    ),
                                    Text('${item.quantity}', style: const TextStyle(fontWeight: FontWeight.bold)),
                                    IconButton(
                                      icon: const Icon(Icons.add_circle_outline, size: 20, color: Color(0xFF1A3D63)),
                                      onPressed: () => onlineCart.updateQuantity(item.product.id, item.quantity + 1),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.05),
                            blurRadius: 8,
                            offset: const Offset(0, -3),
                          ),
                        ],
                      ),
                      child: SafeArea(
                        top: false,
                        child: Column(
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Text('Total Amount:', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                                Text('PKR ${onlineCart.subtotal.toStringAsFixed(0)}',
                                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF1A3D63))),
                              ],
                            ),
                            const SizedBox(height: 12),
                            SizedBox(
                              width: double.infinity,
                              height: 48,
                              child: ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: const Color(0xFF1A3D63),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                ),
                                onPressed: () {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(
                                      content: Text('Online Delivery Checkout is currently in demo mode.'),
                                      behavior: SnackBarBehavior.floating,
                                    ),
                                  );
                                },
                                child: const Text('Order Online / Delivery Checkout',
                                    style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                )
              : Center(
                  child: Padding(
                    padding: const EdgeInsets.all(AppDimensions.paddingLarge),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Image.asset(
                          'assets/images/cart2.png',
                          width: 72,
                          height: 72,
                          fit: BoxFit.contain,
                        ),
                        const SizedBox(height: AppDimensions.space20),
                        const Text(
                          'Your Online Cart is Empty',
                          style: TextStyle(
                            fontSize: 20.0,
                            fontWeight: FontWeight.bold,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: AppDimensions.space8),
                        const Text(
                          'Browse the catalog to add items for home delivery, or start an in-store session to scan products inside Happy Mart.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 13.5,
                            color: AppColors.textSecondary,
                            height: 1.4,
                          ),
                        ),
                        const SizedBox(height: AppDimensions.space24),
                        PrimaryButton(
                          label: 'Start In-Store Session',
                          icon: const Icon(
                            Icons.qr_code_scanner_rounded,
                            color: AppColors.textWhite,
                            size: 20,
                          ),
                          onPressed: onStartSessionTap ?? () {},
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

/// Profile Tab Destination Screen (Index 4) - Preview stub for SG-017
class ProfilePreviewTabScreen extends StatelessWidget {
  final VoidCallback? onEditProfileTap;
  final VoidCallback? onLogoutTap;

  const ProfilePreviewTabScreen({
    super.key,
    this.onEditProfileTap,
    this.onLogoutTap,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text(
          'Account & Settings',
          style: TextStyle(
            color: AppColors.primaryNavy,
            fontSize: 18.0,
            fontWeight: FontWeight.bold,
          ),
        ),
        backgroundColor: AppColors.cardWhite,
        elevation: 0.5,
        centerTitle: false,
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppDimensions.paddingMedium),
        children: [
          // User Card
          Container(
            padding: const EdgeInsets.all(AppDimensions.space16),
            decoration: BoxDecoration(
              color: AppColors.cardWhite,
              borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
              border: Border.all(color: AppColors.borderLight),
            ),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 30,
                  backgroundColor: AppColors.primaryNavy,
                  child: const Text(
                    'HM',
                    style: TextStyle(
                      color: AppColors.textWhite,
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                const SizedBox(width: AppDimensions.space16),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Muhammad Hayat',
                        style: TextStyle(
                          fontSize: 16.0,
                          fontWeight: FontWeight.bold,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      SizedBox(height: 4),
                      Text(
                        'Customer • Sector F-7, Islamabad',
                        style: TextStyle(
                          fontSize: 12.0,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppDimensions.space16),

          // Menu Options
          _buildMenuSection([
            _MenuItem(icon: Icons.history_rounded, title: 'Purchase History & Receipts'),
            _MenuItem(icon: Icons.payment_rounded, title: 'Saved Payment Methods (JazzCash/EasyPaisa)'),
            _MenuItem(icon: Icons.shield_outlined, title: 'Privacy & Security'),
            _MenuItem(icon: Icons.help_outline_rounded, title: 'Help & Customer Support'),
          ]),
        ],
      ),
    );
  }

  Widget _buildMenuSection(List<_MenuItem> items) {
    return Material(
      color: AppColors.cardWhite,
      shape: RoundedRectangleBorder(
        side: const BorderSide(color: AppColors.borderLight),
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
      ),
      child: Column(
        children: items.map((item) {
          return ListTile(
            leading: Icon(item.icon, color: AppColors.primaryNavy, size: 22),
            title: Text(
              item.title,
              style: const TextStyle(fontSize: 14.0, fontWeight: FontWeight.w500),
            ),
            trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
            onTap: () {},
          );
        }).toList(),
      ),
    );
  }
}

class _MenuItem {
  final IconData icon;
  final String title;

  _MenuItem({required this.icon, required this.title});
}
