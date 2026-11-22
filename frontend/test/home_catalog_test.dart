import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/catalog/data/models/product_model.dart';
import 'package:scango/features/catalog/data/repositories/product_repository.dart';
import 'package:scango/features/catalog/presentation/bloc/product_bloc.dart';
import 'package:scango/features/catalog/presentation/bloc/product_event.dart';
import 'package:scango/features/catalog/presentation/bloc/product_state.dart';
import 'package:scango/features/catalog/presentation/screens/home_screen.dart';
import 'package:scango/features/catalog/presentation/widgets/category_chip_list.dart';
import 'package:scango/features/catalog/presentation/widgets/product_card.dart';
import 'package:scango/features/catalog/presentation/widgets/promo_banner_carousel.dart';

class MockTestProductRepository implements ProductRepository {
  final List<ProductModel> items;

  MockTestProductRepository([List<ProductModel>? customItems])
      : items = customItems ??
            [
              const ProductModel(
                barcode: '8964000101114',
                name: 'Shan Biryani Masala 50g',
                category: 'Spices',
                price: 130.0,
                unit: 'pack',
              ),
              const ProductModel(
                barcode: '8964000301019',
                name: 'Olper\'s Milk 1L',
                category: 'Dairy',
                price: 290.0,
                unit: 'tetrapack',
              ),
              const ProductModel(
                barcode: '8964000401016',
                name: 'Tapal Danedar Tea 450g',
                category: 'Beverages',
                price: 680.0,
                unit: 'box',
              ),
            ];

  @override
  Future<List<ProductModel>> getProducts({
    String? query,
    String? category,
    int limit = 20,
    int offset = 0,
  }) async {
    Iterable<ProductModel> list = items;
    if (category != null && category.isNotEmpty && category != 'All') {
      list = list.where((p) => p.category.toLowerCase() == category.toLowerCase());
    }
    if (query != null && query.isNotEmpty) {
      final q = query.toLowerCase();
      list = list.where((p) =>
          p.name.toLowerCase().contains(q) ||
          p.category.toLowerCase().contains(q) ||
          p.barcode.contains(q));
    }
    return list.skip(offset).take(limit).toList();
  }

  @override
  Future<List<String>> getCategories() async {
    return ['All', 'Spices', 'Dairy', 'Beverages'];
  }

  @override
  Future<ProductModel?> getProductByBarcode(String barcode) async {
    final matches = items.where((p) => p.barcode == barcode);
    return matches.isNotEmpty ? matches.first : null;
  }
}

void main() {
  group('SG-015: Product Model & Repository Tests', () {
    test('ProductModel parses JSON correctly and formats price in PKR', () {
      final json = {
        'barcode': '8964000101114',
        'name': 'Shan Biryani Masala 50g',
        'category': 'Spices',
        'price': 130,
        'unit': 'pack',
        'stock_quantity': 150,
      };

      final product = ProductModel.fromJson(json);
      expect(product.barcode, '8964000101114');
      expect(product.name, 'Shan Biryani Masala 50g');
      expect(product.price, 130.0);
      expect(product.formattedPrice, 'Rs. 130');
      expect(product.stockQuantity, 150);
    });

    test('DefaultProductRepository fallback returns Pakistani grocery items', () async {
      final repo = DefaultProductRepository();
      final products = await repo.getProducts();
      expect(products.isNotEmpty, true);
      expect(products.any((p) => p.name.contains('Shan Biryani')), true);

      final categories = await repo.getCategories();
      expect(categories.first, 'All');
      expect(categories.length, greaterThan(3));
    });
  });

  group('SG-015: ProductBloc State Transitions', () {
    late MockTestProductRepository mockRepo;
    late ProductBloc bloc;

    setUp(() {
      mockRepo = MockTestProductRepository();
      bloc = ProductBloc(productRepository: mockRepo);
    });

    tearDown(() {
      bloc.close();
    });

    test('emits [ProductLoadingState, ProductLoadedState] on LoadProductsEvent', () async {
      expectLater(
        bloc.stream,
        emitsInOrder([
          isA<ProductLoadingState>(),
          isA<ProductLoadedState>().having((s) => s.products.length, 'length', 3),
        ]),
      );

      bloc.add(const LoadProductsEvent());
    });

    test('filters by category on CategorySelectedEvent', () async {
      bloc.add(const LoadProductsEvent());
      await bloc.stream.firstWhere((s) => s is ProductLoadedState);

      expectLater(
        bloc.stream,
        emits(
          isA<ProductLoadedState>()
              .having((s) => s.selectedCategory, 'selectedCategory', 'Spices')
              .having((s) => s.products.length, 'products length', 1),
        ),
      );

      bloc.add(const CategorySelectedEvent('Spices'));
    });

    test('filters by keyword search query on SearchQueryChangedEvent', () async {
      bloc.add(const LoadProductsEvent());
      await bloc.stream.firstWhere((s) => s is ProductLoadedState);

      expectLater(
        bloc.stream,
        emits(
          isA<ProductLoadedState>()
              .having((s) => s.searchQuery, 'searchQuery', 'Milk')
              .having((s) => s.products.length, 'products length', 1),
        ),
      );

      bloc.add(const SearchQueryChangedEvent('Milk'));
    });
  });

  group('SG-015: Store Home Catalog Screen Widgets (Home.png)', () {
    testWidgets('HomeScreen renders store header, search bar, carousel, categories, and products',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockTestProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: HomeScreen(productRepository: mockRepo),
        ),
      );

      // Wait for BLoC loading to finish
      await tester.pumpAndSettle();

      // 1. Verify Store Header
      expect(find.text('Happy Mart'), findsOneWidget);
      expect(find.text('Sector F-7, Islamabad'), findsOneWidget);
      expect(find.byIcon(Icons.notifications_none_rounded), findsOneWidget);

      // 2. Verify Search Bar
      expect(find.text('Search Products, Brands, Barcodes...'), findsOneWidget);
      expect(find.byType(TextField), findsOneWidget);

      // 3. Verify Promo Banner Carousel
      expect(find.byType(PromoBannerCarousel), findsOneWidget);
      expect(find.text('Flash Sale Up to 50% Off!'), findsOneWidget);

      // 4. Verify Categories
      expect(find.byType(CategoryChipList), findsOneWidget);
      expect(find.text('Categories'), findsOneWidget);
      expect(find.text('All'), findsOneWidget);
      expect(find.text('Spices'), findsOneWidget);

      // 5. Verify Products Grid
      expect(find.byType(ProductCard), findsNWidgets(3));
      expect(find.text('Shan Biryani Masala 50g'), findsOneWidget);
      expect(find.text('Rs. 130'), findsOneWidget);
      expect(find.text('Olper\'s Milk 1L'), findsOneWidget);
      expect(find.text('Rs. 290'), findsOneWidget);
    });

    testWidgets('Tapping category chip filters product grid', (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockTestProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: HomeScreen(productRepository: mockRepo),
        ),
      );
      await tester.pumpAndSettle();

      // Tap on 'Spices' category chip
      await tester.tap(find.text('Spices'));
      await tester.pumpAndSettle();

      // Only Shan Biryani should be visible
      expect(find.text('Shan Biryani Masala 50g'), findsOneWidget);
      expect(find.text('Olper\'s Milk 1L'), findsNothing);
      expect(find.text('Clear Filter'), findsOneWidget);

      // Tap 'Clear Filter'
      await tester.tap(find.text('Clear Filter'));
      await tester.pumpAndSettle();

      expect(find.text('Shan Biryani Masala 50g'), findsOneWidget);
      expect(find.text('Olper\'s Milk 1L'), findsOneWidget);
    });

    testWidgets('Searching keyword updates product list or displays empty state',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockTestProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: HomeScreen(productRepository: mockRepo),
        ),
      );
      await tester.pumpAndSettle();

      // Enter search term
      await tester.enterText(find.byType(TextField), 'Tea');
      await tester.pumpAndSettle();

      expect(find.text('Tapal Danedar Tea 450g'), findsOneWidget);
      expect(find.text('Shan Biryani Masala 50g'), findsNothing);

      // Enter non-existent item
      await tester.enterText(find.byType(TextField), 'Unobtainium');
      await tester.pumpAndSettle();

      expect(find.text('No Products Found'), findsOneWidget);
      expect(find.text('Reset All Filters'), findsOneWidget);

      // Tap Reset
      await tester.tap(find.text('Reset All Filters'));
      await tester.pumpAndSettle();

      expect(find.byType(ProductCard), findsNWidgets(3));
    });
  });
}
