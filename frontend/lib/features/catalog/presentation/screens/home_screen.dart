import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../data/models/product_model.dart';
import '../../data/repositories/product_repository.dart';
import '../bloc/product_bloc.dart';
import '../bloc/product_event.dart';
import '../bloc/product_state.dart';
import '../widgets/category_chip_list.dart';
import '../widgets/product_card.dart';
import '../widgets/promo_banner_carousel.dart';

/// Store Home & Catalog Screen (CUST-05)
/// Reference: docs/FRONTEND_SPEC.md & UI/Mobile/Home.png
class HomeScreen extends StatelessWidget {
  final ProductRepository? productRepository;
  final Function(ProductModel)? onProductSelected;
  final VoidCallback? onNotificationTap;
  final VoidCallback? onStartScanTap;

  const HomeScreen({
    super.key,
    this.productRepository,
    this.onProductSelected,
    this.onNotificationTap,
    this.onStartScanTap,
  });

  @override
  Widget build(BuildContext context) {
    return BlocProvider<ProductBloc>(
      create: (context) => ProductBloc(
        productRepository: productRepository ?? DefaultProductRepository(),
      )..add(const LoadProductsEvent()),
      child: HomeScreenView(
        onProductSelected: onProductSelected,
        onNotificationTap: onNotificationTap,
        onStartScanTap: onStartScanTap,
      ),
    );
  }
}

class HomeScreenView extends StatefulWidget {
  final Function(ProductModel)? onProductSelected;
  final VoidCallback? onNotificationTap;
  final VoidCallback? onStartScanTap;

  const HomeScreenView({
    super.key,
    this.onProductSelected,
    this.onNotificationTap,
    this.onStartScanTap,
  });

  @override
  State<HomeScreenView> createState() => _HomeScreenViewState();
}

class _HomeScreenViewState extends State<HomeScreenView> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: BlocConsumer<ProductBloc, ProductState>(
          listener: (context, state) {
            if (state is ProductErrorState) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(state.message),
                  backgroundColor: AppColors.alertRed,
                ),
              );
            }
          },
          builder: (context, state) {
            return RefreshIndicator(
              onRefresh: () async {
                context.read<ProductBloc>().add(const RefreshProductsEvent());
              },
              color: AppColors.primaryNavy,
              child: CustomScrollView(
                slivers: [
                  // 1. Top Store Header
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(
                        AppDimensions.paddingMedium,
                        AppDimensions.space12,
                        AppDimensions.paddingMedium,
                        AppDimensions.space8,
                      ),
                      child: _buildStoreHeader(context),
                    ),
                  ),

                  // 2. Search Input Bar
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: AppDimensions.paddingMedium,
                        vertical: AppDimensions.space8,
                      ),
                      child: _buildSearchBar(context, state),
                    ),
                  ),

                  // 3. Promotional Banner Carousel (shown only when not actively searching)
                  if (_searchController.text.isEmpty) ...[
                    const SliverToBoxAdapter(
                      child: Padding(
                        padding: EdgeInsets.symmetric(vertical: AppDimensions.space8),
                        child: PromoBannerCarousel(),
                      ),
                    ),
                  ],

                  // 4. Categories Section
                  if (state is ProductLoadedState) ...[
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(
                          AppDimensions.paddingMedium,
                          AppDimensions.space12,
                          AppDimensions.paddingMedium,
                          AppDimensions.space8,
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Categories',
                              style: TextStyle(
                                fontSize: 18.0,
                                fontWeight: FontWeight.bold,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            if (state.selectedCategory != 'All')
                              TextButton(
                                onPressed: () {
                                  context.read<ProductBloc>().add(
                                        const CategorySelectedEvent('All'),
                                      );
                                },
                                child: const Text(
                                  'Clear Filter',
                                  style: TextStyle(
                                    color: AppColors.primaryNavy,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                    SliverToBoxAdapter(
                      child: CategoryChipList(
                        categories: state.categories,
                        selectedCategory: state.selectedCategory,
                        onCategorySelected: (category) {
                          context.read<ProductBloc>().add(
                                CategorySelectedEvent(category),
                              );
                        },
                      ),
                    ),
                    const SliverToBoxAdapter(
                      child: SizedBox(height: AppDimensions.space16),
                    ),
                  ],

                  // 5. Products Section Title
                  if (state is ProductLoadedState)
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: AppDimensions.paddingMedium,
                          vertical: AppDimensions.space8,
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              state.selectedCategory == 'All'
                                  ? 'All Grocery Products'
                                  : state.selectedCategory,
                              style: const TextStyle(
                                fontSize: 18.0,
                                fontWeight: FontWeight.bold,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            Text(
                              '${state.products.length} items',
                              style: const TextStyle(
                                color: AppColors.textSecondary,
                                fontSize: 13.0,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                  // 6. Products Grid or State View
                  _buildContentSliver(context, state),

                  // Bottom padding
                  const SliverToBoxAdapter(
                    child: SizedBox(height: AppDimensions.space32),
                  ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildStoreHeader(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Row(
          children: [
            Container(
              padding: const EdgeInsets.all(AppDimensions.space8),
              decoration: BoxDecoration(
                color: AppColors.primaryNavy.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.location_on_rounded,
                color: AppColors.primaryNavy,
                size: 20,
              ),
            ),
            const SizedBox(width: AppDimensions.space8),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Text(
                      'Happy Mart',
                      style: TextStyle(
                        fontSize: 16.0,
                        fontWeight: FontWeight.bold,
                        color: AppColors.primaryNavy,
                      ),
                    ),
                    Icon(
                      Icons.keyboard_arrow_down_rounded,
                      size: 18,
                      color: AppColors.primaryNavy,
                    ),
                  ],
                ),
                Text(
                  'Sector F-7, Islamabad',
                  style: TextStyle(
                    fontSize: 12.0,
                    color: AppColors.textSecondary.withValues(alpha: 0.9),
                  ),
                ),
              ],
            ),
          ],
        ),
        Row(
          children: [
            // Notification Bell with Badge
            IconButton(
              icon: Stack(
                clipBehavior: Clip.none,
                children: [
                  const Icon(
                    Icons.notifications_none_rounded,
                    color: AppColors.textPrimary,
                    size: 26,
                  ),
                  Positioned(
                    top: -2,
                    right: -2,
                    child: Container(
                      width: 9,
                      height: 9,
                      decoration: const BoxDecoration(
                        color: AppColors.alertRed,
                        shape: BoxShape.circle,
                      ),
                    ),
                  ),
                ],
              ),
              onPressed: widget.onNotificationTap ?? () {},
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildSearchBar(BuildContext context, ProductState state) {
    return Container(
      height: 48.0,
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        border: Border.all(color: AppColors.borderLight, width: 1.0),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 6.0,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: TextField(
        controller: _searchController,
        onChanged: (value) {
          context.read<ProductBloc>().add(SearchQueryChangedEvent(value));
        },
        decoration: InputDecoration(
          hintText: 'Search Products, Brands, Barcodes...',
          hintStyle: const TextStyle(
            color: AppColors.textMuted,
            fontSize: 14.0,
          ),
          prefixIcon: const Icon(
            Icons.search_rounded,
            color: AppColors.textSecondary,
            size: 22,
          ),
          suffixIcon: _searchController.text.isNotEmpty
              ? IconButton(
                  icon: const Icon(Icons.clear_rounded, size: 20),
                  onPressed: () {
                    _searchController.clear();
                    context
                        .read<ProductBloc>()
                        .add(const SearchQueryChangedEvent(''));
                  },
                )
              : const Icon(
                  Icons.tune_rounded,
                  color: AppColors.textMuted,
                  size: 20,
                ),
          border: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(vertical: 12.0),
        ),
      ),
    );
  }

  Widget _buildContentSliver(BuildContext context, ProductState state) {
    if (state is ProductLoadingState) {
      return const SliverFillRemaining(
        hasScrollBody: false,
        child: Center(
          child: CircularProgressIndicator(color: AppColors.primaryNavy),
        ),
      );
    }

    if (state is ProductErrorState) {
      return SliverFillRemaining(
        hasScrollBody: false,
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(AppDimensions.space24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(
                  Icons.error_outline_rounded,
                  size: 54,
                  color: AppColors.alertRed,
                ),
                const SizedBox(height: AppDimensions.space12),
                Text(
                  state.message,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 14.0,
                  ),
                ),
                const SizedBox(height: AppDimensions.space16),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primaryNavy,
                    foregroundColor: AppColors.textWhite,
                  ),
                  onPressed: () {
                    context.read<ProductBloc>().add(const LoadProductsEvent());
                  },
                  child: const Text('Retry'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    if (state is ProductLoadedState) {
      if (state.products.isEmpty) {
        return SliverFillRemaining(
          hasScrollBody: false,
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(AppDimensions.space24),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.search_off_rounded,
                    size: 64,
                    color: AppColors.textMuted.withValues(alpha: 0.6),
                  ),
                  const SizedBox(height: AppDimensions.space12),
                  const Text(
                    'No Products Found',
                    style: TextStyle(
                      fontSize: 16.0,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: AppDimensions.space6),
                  Text(
                    state.searchQuery.isNotEmpty
                        ? 'No grocery items match "${state.searchQuery}".'
                        : 'No active items found in ${state.selectedCategory}.',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 13.0,
                    ),
                  ),
                  const SizedBox(height: AppDimensions.space16),
                  if (state.searchQuery.isNotEmpty || state.selectedCategory != 'All')
                    OutlinedButton(
                      onPressed: () {
                        _searchController.clear();
                        context.read<ProductBloc>().add(
                              const LoadProductsEvent(category: 'All', query: ''),
                            );
                      },
                      child: const Text('Reset All Filters'),
                    ),
                ],
              ),
            ),
          ),
        );
      }

      return SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: AppDimensions.paddingMedium),
        sliver: SliverGrid(
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: AppDimensions.space12,
            crossAxisSpacing: AppDimensions.space12,
            childAspectRatio: 0.68,
          ),
          delegate: SliverChildBuilderDelegate(
            (context, index) {
              final product = state.products[index];
              return ProductCard(
                product: product,
                onTap: () {
                  if (widget.onProductSelected != null) {
                    widget.onProductSelected!(product);
                  }
                },
              );
            },
            childCount: state.products.length,
          ),
        ),
      );
    }

    return const SliverToBoxAdapter(child: SizedBox.shrink());
  }
}
