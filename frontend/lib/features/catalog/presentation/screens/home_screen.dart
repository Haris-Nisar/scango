import 'package:firebase_auth/firebase_auth.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_state.dart';
import '../../../auth/presentation/screens/login_screen.dart';
import '../../data/models/product_model.dart';
import '../../data/repositories/product_repository.dart';
import '../../data/services/online_cart_service.dart';
import '../../../scanner/presentation/widgets/add_to_cart_sheet.dart';
import '../bloc/product_bloc.dart';
import '../bloc/product_event.dart';
import '../bloc/product_state.dart';
import '../widgets/product_card.dart';

/// Store Home & Catalog Screen
/// Exactly matching Happy Mart Home specification (Image Left Panel)
class HomeScreen extends StatelessWidget {
  final ProductRepository? productRepository;
  final Function(ProductModel)? onProductSelected;
  final VoidCallback? onNotificationTap;
  final VoidCallback? onStartScanTap;
  final String? activeSessionId;

  const HomeScreen({
    super.key,
    this.productRepository,
    this.onProductSelected,
    this.onNotificationTap,
    this.onStartScanTap,
    this.activeSessionId,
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
        activeSessionId: activeSessionId,
      ),
    );
  }
}

class HomeScreenView extends StatefulWidget {
  final Function(ProductModel)? onProductSelected;
  final VoidCallback? onNotificationTap;
  final VoidCallback? onStartScanTap;
  final String? activeSessionId;

  const HomeScreenView({
    super.key,
    this.onProductSelected,
    this.onNotificationTap,
    this.onStartScanTap,
    this.activeSessionId,
  });

  @override
  State<HomeScreenView> createState() => _HomeScreenViewState();
}

class _HomeScreenViewState extends State<HomeScreenView> {
  final TextEditingController _searchController = TextEditingController();

  static const Color brandNavy = Color(0xFF1A3D63);

  final List<Map<String, dynamic>> _categories = [
    {
      'title': 'Beverages',
      'icon': Icons.local_drink_rounded,
      'category': 'Beverages',
    },
    {
      'title': 'Snacks',
      'icon': Icons.fastfood_rounded,
      'category': 'Snacks',
    },
    {
      'title': 'Bakery',
      'icon': Icons.bakery_dining_rounded,
      'category': 'Bakery',
    },
    {
      'title': 'Dairy',
      'icon': Icons.kitchen_rounded,
      'category': 'Dairy',
    },
    {
      'title': 'Produce',
      'icon': Icons.eco_rounded,
      'category': 'Produce',
    },
    {
      'title': 'Pantry',
      'icon': Icons.shopping_basket_rounded,
      'category': 'Pantry',
    },
  ];

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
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
              color: brandNavy,
              child: CustomScrollView(
                slivers: [
                  // 1. Top Header Container (Brand Navy #1A3D63)
                  SliverToBoxAdapter(
                    child: _buildTopNavyHeader(context, state),
                  ),

                  const SliverToBoxAdapter(child: SizedBox(height: 16)),

                  // 2. Flash Sale Banner (Shown when not searching)
                  if (_searchController.text.isEmpty) ...[
                    SliverToBoxAdapter(
                      child: _buildFlashSaleBanner(),
                    ),
                    const SliverToBoxAdapter(child: SizedBox(height: 18)),

                    // 3. Categories Heading & 2x3 Grid
                    SliverToBoxAdapter(
                      child: _buildCategoriesSection(context, state),
                    ),
                    const SliverToBoxAdapter(child: SizedBox(height: 18)),
                  ],

                  // 4. Products List / Search Results Header
                  if (state is ProductLoadedState) ...[
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16.0),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              _searchController.text.isNotEmpty
                                  ? 'Search Results'
                                  : 'Featured Products',
                              style: const TextStyle(
                                fontSize: 16.0,
                                fontWeight: FontWeight.bold,
                                color: Colors.black87,
                              ),
                            ),
                            if (state.selectedCategory != 'All' || _searchController.text.isNotEmpty)
                              TextButton(
                                onPressed: () {
                                  _searchController.clear();
                                  context.read<ProductBloc>().add(
                                        const LoadProductsEvent(category: 'All', query: ''),
                                      );
                                },
                                child: const Text(
                                  'Clear Filter',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                    color: brandNavy,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                    const SliverToBoxAdapter(child: SizedBox(height: 10)),
                  ],

                  // 5. Products Grid
                  _buildContentSliver(context, state),

                  const SliverToBoxAdapter(child: SizedBox(height: 24)),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  /// 1. Top Store Header with Store Name, Mian Channu, Bell, Login Pill, and Search Bar
  Widget _buildTopNavyHeader(BuildContext context, ProductState state) {
    return Container(
      color: brandNavy,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Left: Store Logo & Location
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    padding: const EdgeInsets.all(6),
                    child: Image.asset(
                      'assets/images/app-logo.png',
                      color: Colors.white,
                      fit: BoxFit.contain,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Happy Mart',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 0.2,
                        ),
                      ),
                      const SizedBox(height: 1),
                      Text(
                        widget.activeSessionId != null
                            ? 'Session: ${widget.activeSessionId}'
                            : 'Mian Channu, Pakistan',
                        style: TextStyle(
                          color: widget.activeSessionId != null
                              ? Colors.lightGreenAccent
                              : Colors.white70,
                          fontSize: 11,
                          fontWeight: widget.activeSessionId != null
                              ? FontWeight.w600
                              : FontWeight.normal,
                        ),
                      ),
                    ],
                  ),
                ],
              ),

              // Right: Notification Bell & White Login Button
              Row(
                children: [
                  IconButton(
                    icon: const Icon(
                      Icons.notifications_rounded,
                      color: Colors.white,
                      size: 24,
                    ),
                    onPressed: widget.onNotificationTap ?? () {},
                  ),
                  const SizedBox(width: 2),
                  BlocBuilder<AuthBloc, AuthState>(
                    builder: (context, authState) {
                      String label = 'Login';
                      if (authState is AuthAuthenticated) {
                        label = authState.user.fullName.split(' ').first;
                      } else {
                        final fb = FirebaseAuth.instance.currentUser;
                        if (fb != null) {
                          if (fb.displayName != null && fb.displayName!.isNotEmpty) {
                            label = fb.displayName!.split(' ').first;
                          } else if (fb.email != null && fb.email!.isNotEmpty) {
                            label = fb.email!.split('@').first;
                          }
                        }
                      }

                      return GestureDetector(
                        onTap: () {
                          if (label == 'Login') {
                            Navigator.push(
                              context,
                              MaterialPageRoute(builder: (_) => const LoginScreen()),
                            );
                          }
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(20),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.1),
                                blurRadius: 4,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Text(
                            label,
                            style: const TextStyle(
                              color: brandNavy,
                              fontSize: 12.5,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ],
          ),

          const SizedBox(height: 14),

          // Search Bar inside Header
          Container(
            height: 44,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(25),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.08),
                  blurRadius: 6,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: TextField(
              controller: _searchController,
              onChanged: (val) {
                context.read<ProductBloc>().add(SearchQueryChangedEvent(val));
              },
              style: const TextStyle(fontSize: 13, color: Colors.black87),
              decoration: InputDecoration(
                hintText: 'Search Products, Brands...',
                hintStyle: const TextStyle(fontSize: 12.5, color: Colors.black38),
                prefixIcon: const Icon(Icons.search_rounded, color: Colors.black45, size: 20),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear_rounded, size: 18, color: Colors.black45),
                        onPressed: () {
                          _searchController.clear();
                          context.read<ProductBloc>().add(const SearchQueryChangedEvent(''));
                        },
                      )
                    : null,
                border: InputBorder.none,
                contentPadding: const EdgeInsets.symmetric(vertical: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 2. Flash Sale Banner matching Happy Mart Mockup
  Widget _buildFlashSaleBanner() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: brandNavy,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: brandNavy.withValues(alpha: 0.25),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          // Left Column
          Expanded(
            flex: 6,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: const Text(
                    'Flash Sale',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Up to 70 %  Off',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 19,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 0.3,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'On top electronics & Gadgets',
                  style: TextStyle(
                    color: Colors.white70,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(height: 12),
                GestureDetector(
                  onTap: () {
                    context.read<ProductBloc>().add(const LoadProductsEvent(category: 'Beverages'));
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.1),
                          blurRadius: 4,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: const Text(
                      'Shop Now',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: brandNavy,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Right Column: Real Smartphone Product Image
          Expanded(
            flex: 4,
            child: Container(
              height: 110,
              alignment: Alignment.centerRight,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: Image.asset(
                  'assets/images/discount_phone.png',
                  fit: BoxFit.contain,
                  errorBuilder: (context, error, stackTrace) => _buildPhoneGraphic(),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// 3. Categories 2x3 Grid matching Happy Mart Mockup
  Widget _buildCategoriesSection(BuildContext context, ProductState state) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Categories',
                style: TextStyle(
                  fontSize: 16.0,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              Icon(
                Icons.keyboard_arrow_down_rounded,
                color: Colors.black87,
                size: 22,
              ),
            ],
          ),
          const SizedBox(height: 12),

          // 2 rows x 3 columns Grid of Dark Navy Cards
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: _categories.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 3,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 1.05,
            ),
            itemBuilder: (context, index) {
              final cat = _categories[index];
              final isSelected = state is ProductLoadedState && state.selectedCategory == cat['category'];

              return GestureDetector(
                onTap: () {
                  context.read<ProductBloc>().add(
                        LoadProductsEvent(
                          category: isSelected ? 'All' : cat['category'],
                        ),
                      );
                },
                child: Container(
                  decoration: BoxDecoration(
                    color: isSelected ? const Color(0xFF2E598A) : brandNavy,
                    borderRadius: BorderRadius.circular(14),
                    border: isSelected ? Border.all(color: Colors.white, width: 1.5) : null,
                    boxShadow: [
                      BoxShadow(
                        color: brandNavy.withValues(alpha: 0.2),
                        blurRadius: 6,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        cat['icon'] as IconData,
                        color: Colors.white,
                        size: 28,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        cat['title'] as String,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildPhoneGraphic() {
    return Container(
      width: 80,
      height: 108,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFF2F4F7), Color(0xFFD6DCE2)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white, width: 2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.25),
            blurRadius: 8,
            offset: const Offset(2, 4),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned(
            top: 10,
            right: 8,
            child: Container(
              width: 36,
              height: 44,
              decoration: BoxDecoration(
                color: const Color(0xFFE2E7EC),
                borderRadius: BorderRadius.circular(10),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.1),
                    blurRadius: 4,
                  ),
                ],
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: [
                      _buildLens(),
                      _buildLens(),
                    ],
                  ),
                  _buildLens(),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLens() {
    return Container(
      width: 10,
      height: 10,
      decoration: BoxDecoration(
        color: const Color(0xFF1C2024),
        shape: BoxShape.circle,
        border: Border.all(color: const Color(0xFF6B7280), width: 1.2),
      ),
      child: Center(
        child: Container(
          width: 3,
          height: 3,
          decoration: const BoxDecoration(
            color: Color(0xFF4B6BFB),
            shape: BoxShape.circle,
          ),
        ),
      ),
    );
  }

  void _openProductDetails(BuildContext context, ProductModel product) {
    AddToCartSheet.show(
      context,
      product: product,
      onAddToCart: (prod, quantity, notes) {
        OnlineCartService().addItem(prod, quantity: quantity);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('${prod.name} (x$quantity) added to your online cart!'),
            behavior: SnackBarBehavior.floating,
            backgroundColor: brandNavy,
            duration: const Duration(seconds: 2),
          ),
        );
      },
    );
  }

  Widget _buildContentSliver(BuildContext context, ProductState state) {
    if (state is ProductLoadingState) {
      return const SliverToBoxAdapter(
        child: Center(
          child: Padding(
            padding: EdgeInsets.all(24.0),
            child: CircularProgressIndicator(color: brandNavy),
          ),
        ),
      );
    }

    if (state is ProductLoadedState) {
      if (state.products.isEmpty) {
        return const SliverToBoxAdapter(
          child: Padding(
            padding: EdgeInsets.all(24.0),
            child: Center(
              child: Text(
                'No products match your selection.',
                style: TextStyle(color: Colors.black54, fontSize: 13),
              ),
            ),
          ),
        );
      }

      return SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 16.0),
        sliver: SliverGrid(
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 0.72,
          ),
          delegate: SliverChildBuilderDelegate(
            (context, index) {
              final product = state.products[index];
              return ProductCard(
                product: product,
                onTap: () {
                  if (widget.onProductSelected != null) {
                    widget.onProductSelected!(product);
                  } else {
                    _openProductDetails(context, product);
                  }
                },
                onAddToCart: () => _openProductDetails(context, product),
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
