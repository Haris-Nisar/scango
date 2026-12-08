import 'package:material_ui/material_ui.dart';

/// Custom Bottom Navigation Bar matching Happy Mart design specification (#1A3D63)
class CustomBottomNavBar extends StatelessWidget {
  final int currentIndex;
  final ValueChanged<int> onTabSelected;
  final VoidCallback onCenterActionTap;
  final int cartBadgeCount;
  final int unreadMessagesCount;

  static const Color brandNavy = Color(0xFF1A3D63);

  const CustomBottomNavBar({
    super.key,
    required this.currentIndex,
    required this.onTabSelected,
    required this.onCenterActionTap,
    this.cartBadgeCount = 0,
    this.unreadMessagesCount = 0,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.transparent,
      ),
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.bottomCenter,
        children: [
          // 1. Navy Bottom Bar Base
          Container(
            decoration: const BoxDecoration(
              color: brandNavy,
              boxShadow: [
                BoxShadow(
                  color: Colors.black26,
                  blurRadius: 10,
                  offset: Offset(0, -3),
                ),
              ],
            ),
            child: SafeArea(
              top: false,
              child: SizedBox(
                height: 64,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    // 1. Home
                    _buildNavItem(
                      index: 0,
                      imageAsset: 'assets/images/menu_home.png',
                      label: 'Home',
                    ),

                    // 2. Messages
                    _buildNavItem(
                      index: 1,
                      imageAsset: 'assets/images/menu_messages.png',
                      label: 'Messages',
                      badgeCount: unreadMessagesCount,
                    ),

                    // 3. Center Space reserved for elevated Start Session
                    const Expanded(
                      child: SizedBox(),
                    ),

                    // 4. Cart
                    _buildNavItem(
                      index: 3,
                      imageAsset: 'assets/images/menu_cart.png',
                      label: 'Cart',
                      badgeCount: cartBadgeCount,
                    ),

                    // 5. Profile
                    _buildNavItem(
                      index: 4,
                      imageAsset: 'assets/images/menu_account.png',
                      label: 'Profile',
                    ),
                  ],
                ),
              ),
            ),
          ),

          // 2. Center Elevated Arch with Significantly Bigger Start Session Icon
          Positioned(
            top: -16,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onCenterActionTap,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 60,
                    height: 50,
                    decoration: const BoxDecoration(
                      color: brandNavy,
                      borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
                    ),
                    alignment: Alignment.center,
                    padding: const EdgeInsets.only(top: 4),
                    child: Image.asset(
                      'assets/images/menu_start_session.png',
                      width: 44.0,
                      height: 38.0,
                      color: Colors.white,
                      fit: BoxFit.contain,
                    ),
                  ),
                  const SizedBox(height: 1.0),
                  const Text(
                    'Start Session',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 10.0,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 5.0),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNavItem({
    required int index,
    required String imageAsset,
    required String label,
    int badgeCount = 0,
  }) {
    final isSelected = currentIndex == index;
    final color = isSelected ? Colors.white : Colors.white70;

    return Expanded(
      child: InkWell(
        onTap: () => onTabSelected(index),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Image.asset(
                  imageAsset,
                  color: color,
                  width: 22.0,
                  height: 22.0,
                  fit: BoxFit.contain,
                ),
                if (badgeCount > 0)
                  Positioned(
                    top: -4,
                    right: -6,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                      decoration: const BoxDecoration(
                        color: Colors.redAccent,
                        shape: BoxShape.circle,
                      ),
                      constraints: const BoxConstraints(
                        minWidth: 14,
                        minHeight: 14,
                      ),
                      child: Text(
                        badgeCount > 9 ? '9+' : '$badgeCount',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 9.0,
                          fontWeight: FontWeight.bold,
                        ),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 3.0),
            Text(
              label,
              style: TextStyle(
                color: color,
                fontSize: 10.5,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
