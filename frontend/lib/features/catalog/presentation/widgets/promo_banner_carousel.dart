import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';

class PromoBannerItem {
  final String title;
  final String subtitle;
  final String tag;
  final IconData icon;
  final Color backgroundColor;
  final Color accentColor;

  const PromoBannerItem({
    required this.title,
    required this.subtitle,
    required this.tag,
    required this.icon,
    this.backgroundColor = AppColors.primaryNavy,
    this.accentColor = const Color(0xFFFFB800),
  });
}

class PromoBannerCarousel extends StatefulWidget {
  final List<PromoBannerItem>? banners;

  const PromoBannerCarousel({
    super.key,
    this.banners,
  });

  @override
  State<PromoBannerCarousel> createState() => _PromoBannerCarouselState();
}

class _PromoBannerCarouselState extends State<PromoBannerCarousel> {
  late final PageController _pageController;
  int _currentPage = 0;
  Timer? _autoScrollTimer;

  static const List<PromoBannerItem> defaultBanners = [
    PromoBannerItem(
      title: 'Flash Sale Up to 50% Off!',
      subtitle: 'Instant discount on grocery essentials this weekend.',
      tag: 'SCAN&GO SPECIAL',
      icon: Icons.flash_on_rounded,
      backgroundColor: Color(0xFF1B365D),
      accentColor: Color(0xFFFFB800),
    ),
    PromoBannerItem(
      title: 'Queue-Free Self-Checkout',
      subtitle: 'Scan barcodes with your camera and pay in under 60 seconds.',
      tag: 'ZERO WAITING',
      icon: Icons.qr_code_scanner_rounded,
      backgroundColor: Color(0xFF10233F),
      accentColor: Color(0xFF00E676),
    ),
    PromoBannerItem(
      title: 'Save on Cooking Oils & Ghee',
      subtitle: 'Up to Rs. 150 off on Dalda, Sufi & Mehran pantry staples.',
      tag: 'WEEKLY SAVER',
      icon: Icons.local_offer_rounded,
      backgroundColor: Color(0xFF2A5298),
      accentColor: Color(0xFFFFD54F),
    ),
  ];

  @override
  void initState() {
    super.initState();
    _pageController = PageController(viewportFraction: 0.92);
  }

  @override
  void dispose() {
    _autoScrollTimer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final list = widget.banners ?? defaultBanners;

    return Column(
      children: [
        SizedBox(
          height: 155.0,
          child: PageView.builder(
            controller: _pageController,
            itemCount: list.length,
            onPageChanged: (index) {
              setState(() {
                _currentPage = index;
              });
            },
            itemBuilder: (context, index) {
              final banner = list[index];
              return Container(
                margin: const EdgeInsets.symmetric(horizontal: AppDimensions.space6),
                decoration: BoxDecoration(
                  color: banner.backgroundColor,
                  borderRadius: BorderRadius.circular(AppDimensions.radiusLarge),
                  boxShadow: [
                    BoxShadow(
                      color: banner.backgroundColor.withValues(alpha: 0.25),
                      blurRadius: 10.0,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Stack(
                  children: [
                    // Decorative background pattern
                    Positioned(
                      right: -15,
                      bottom: -20,
                      child: Icon(
                        banner.icon,
                        size: 130,
                        color: Colors.white.withValues(alpha: 0.08),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(AppDimensions.space16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          // Tag
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: AppDimensions.space8,
                              vertical: AppDimensions.space4,
                            ),
                            decoration: BoxDecoration(
                              color: banner.accentColor.withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
                              border: Border.all(
                                color: banner.accentColor.withValues(alpha: 0.6),
                                width: 0.8,
                              ),
                            ),
                            child: Text(
                              banner.tag,
                              style: TextStyle(
                                color: banner.accentColor,
                                fontSize: 10.0,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.8,
                              ),
                            ),
                          ),
                          const SizedBox(height: AppDimensions.space8),
                          // Title
                          Text(
                            banner.title,
                            style: const TextStyle(
                              color: AppColors.textWhite,
                              fontSize: 18.0,
                              fontWeight: FontWeight.bold,
                              height: 1.2,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: AppDimensions.space4),
                          // Subtitle
                          Text(
                            banner.subtitle,
                            style: TextStyle(
                              color: AppColors.textWhite.withValues(alpha: 0.85),
                              fontSize: 12.0,
                              height: 1.3,
                            ),
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
        const SizedBox(height: AppDimensions.space8),
        // Indicators
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(list.length, (index) {
            final isSelected = index == _currentPage;
            return AnimatedContainer(
              duration: const Duration(milliseconds: 250),
              margin: const EdgeInsets.symmetric(horizontal: 3.0),
              width: isSelected ? 20.0 : 6.0,
              height: 6.0,
              decoration: BoxDecoration(
                color: isSelected ? AppColors.primaryNavy : AppColors.border,
                borderRadius: BorderRadius.circular(3.0),
              ),
            );
          }),
        ),
      ],
    );
  }
}
