import 'package:material_ui/material_ui.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/catalog/data/models/product_model.dart';
import 'package:scango/features/catalog/data/repositories/product_repository.dart';
import 'package:scango/features/scanner/presentation/screens/scan_screen.dart';
import 'package:scango/features/scanner/presentation/widgets/add_to_cart_sheet.dart';

/// Mock in-memory ProductRepository for isolated deterministic tests
class MockTestProductRepository implements ProductRepository {
  final Map<String, ProductModel> _inventory;

  MockTestProductRepository([Map<String, ProductModel>? inventory])
      : _inventory = inventory ??
            {
              '8964000101114': const ProductModel(
                barcode: '8964000101114',
                name: 'Shan Biryani Masala 50g',
                category: 'Spices & Recipe Mixes',
                price: 130.0,
                stockQuantity: 50,
                unit: 'pack',
              ),
              '8964000301019': const ProductModel(
                barcode: '8964000301019',
                name: 'Olper\'s Full Cream Milk 1L',
                category: 'Dairy & Breakfast',
                price: 290.0,
                stockQuantity: 100,
                unit: 'tetrapack',
              ),
            };

  @override
  Future<ProductModel?> getProductByBarcode(String barcode) async {
    return _inventory[barcode.trim()];
  }

  @override
  Future<List<ProductModel>> getProducts({
    String? query,
    String? category,
    int limit = 20,
    int offset = 0,
  }) async {
    return _inventory.values.toList();
  }

  @override
  Future<List<String>> getCategories() async {
    return ['All', 'Spices & Recipe Mixes', 'Dairy & Breakfast'];
  }
}

void main() {
  const sample = '8964000101114';
  DefaultProductRepository catalog(void Function(RequestOptions, RequestInterceptorHandler) callback) {
    final dio = Dio(BaseOptions(baseUrl: 'https://store.test/api/v1'));
    dio.interceptors.add(InterceptorsWrapper(onRequest: callback));
    return DefaultProductRepository(dio: dio);
  }

  test('A missing or inactive bundled barcode stays unavailable', () async {
    for (final code in ['PRODUCT_NOT_FOUND', 'PRODUCT_INACTIVE']) {
      final repo = catalog((request, handler) {
        handler.reject(DioException(requestOptions: request,
            response: Response(requestOptions: request, statusCode: 404,
                data: {'error': {'code': code}})));
      });
      expect(await repo.getProductByBarcode(sample), isNull);
    }
  });

  testWidgets('Connection failure shows a lookup error without offering the bundled item', (tester) async {
    final repo = catalog((request, handler) {
      handler.reject(DioException(requestOptions: request, type: DioExceptionType.connectionError));
    });
    await tester.pumpWidget(MaterialApp(home: ScanScreen(
      enableSimulation: true, animateLaser: false, productRepository: repo,
    )));
    await tester.tap(find.text('Simulate Shan Biryani Scan'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Check your connection'), findsOneWidget);
    expect(find.text('Product Not Found'), findsNothing);
    expect(find.byType(AddToCartSheet), findsNothing);
  });

  testWidgets('Scanned product sheet displays the live fractional unit price', (tester) async {
    final repo = catalog((request, handler) {
      expect(request.uri.path, '/api/v1/products/$sample');
      handler.resolve(Response(requestOptions: request, statusCode: 200, data: {
        'success': true, 'data': {'product': {'barcode': sample, 'name': 'Live product', 'price': 129.75}},
      }));
    });
    await tester.pumpWidget(MaterialApp(home: ScanScreen(
      enableSimulation: true, animateLaser: false, productRepository: repo,
    )));
    await tester.tap(find.text('Simulate Shan Biryani Scan'));
    await tester.pumpAndSettle();
    expect(find.text('LIVE PRODUCT'), findsOneWidget);
    expect(find.text('Rs.129.75'), findsNWidgets(2));
  });

  const testProduct = ProductModel(
    barcode: '8964000101114',
    name: 'Shan Biryani Masala 50g',
    description: 'Traditional Pakistani biryani recipe mix.',
    category: 'Spices & Recipe Mixes',
    price: 130.0,
    stockQuantity: 10,
    unit: 'pack',
  );

  group('AddToCartSheet (CUST-10: UI/Mobile/Cart.png) Widget Tests', () {
    testWidgets('Renders product header, title, category, price, stepper, and notes', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: AddToCartSheet(product: testProduct),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Header title and back/close buttons
      expect(find.text('Add to Cart'), findsNWidgets(2));
      expect(find.byIcon(Icons.shopping_cart_rounded), findsOneWidget);
      expect(find.byIcon(Icons.close_rounded), findsOneWidget);

      expect(find.text(testProduct.name.toUpperCase()), findsOneWidget);
      expect(find.text('Rs.130'), findsNWidgets(2));

      // Quantity stepper initial state
      expect(find.text('Quantity'), findsOneWidget);
      expect(find.text('1'), findsOneWidget);

      // Notes field
      expect(find.text('Optional'), findsOneWidget);
      expect(find.text('Add any Notes here...'), findsOneWidget);

      // Add to Cart Button with initial total
      expect(find.text('Rs.130'), findsNWidgets(2));
    });

    testWidgets('Quantity stepper increments, decrements, and updates dynamic total price', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: AddToCartSheet(product: testProduct),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Initially quantity is 1 and total is Rs. 130
      expect(find.text('1'), findsOneWidget);
      expect(find.text('Rs.130'), findsNWidgets(2));

      // Tap decrement when 1 -> Should remain 1 (minimum 1)
      await tester.tap(find.byIcon(Icons.remove_rounded));
      await tester.pumpAndSettle();
      expect(find.text('1'), findsOneWidget);
      expect(find.text('Rs.130'), findsNWidgets(2));

      // Increment to 2
      await tester.tap(find.byIcon(Icons.add_rounded));
      await tester.pumpAndSettle();
      expect(find.text('2'), findsOneWidget);
      expect(find.text('Rs.260'), findsOneWidget);

      // Increment to 3
      await tester.tap(find.byIcon(Icons.add_rounded));
      await tester.pumpAndSettle();
      expect(find.text('3'), findsOneWidget);
      expect(find.text('Rs.390'), findsOneWidget);

      // Decrement back to 2
      await tester.tap(find.byIcon(Icons.remove_rounded));
      await tester.pumpAndSettle();
      expect(find.text('2'), findsOneWidget);
      expect(find.text('Rs.260'), findsOneWidget);
    });

    testWidgets('Tapping Add to Cart invokes callback with product, quantity, and notes', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      ProductModel? addedProduct;
      int addedQuantity = 0;
      String? addedNotes;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: AddToCartSheet(
              product: testProduct,
              onAddToCart: (prod, qty, notes) {
                addedProduct = prod;
                addedQuantity = qty;
                addedNotes = notes;
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Increase quantity to 2
      await tester.tap(find.byIcon(Icons.add_rounded));
      await tester.pumpAndSettle();

      // Enter note
      await tester.enterText(find.byType(TextField), 'Please check expiry date');
      await tester.pumpAndSettle();

      // Tap Add to Cart
      await tester.tap(find.text('Rs.260'));
      await tester.pump(const Duration(milliseconds: 1500));
      await tester.pumpAndSettle();

      expect(addedProduct?.barcode, '8964000101114');
      expect(addedQuantity, 2);
      expect(addedNotes, 'Please check expiry date');
    });
  });

  group('ScanScreen Product Lookup & Transition Tests (SG-023)', () {
    testWidgets('Scanning valid barcode fetches product and launches AddToCartSheet', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockTestProductRepository();
      ProductModel? resolvedProduct;

      await tester.pumpWidget(
        MaterialApp(
          home: ScanScreen(
            enableSimulation: true,
            animateLaser: false,
            productRepository: mockRepo,
            onProductResolved: (prod) {
              resolvedProduct = prod;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Tap simulate scan button (Shan Biryani: 8964000101114)
      await tester.tap(find.text('Simulate Shan Biryani Scan'));
      await tester.pumpAndSettle();

      // Verify resolved product
      expect(resolvedProduct, isNotNull);
      expect(resolvedProduct?.barcode, '8964000101114');

      // Verify AddToCartSheet (CUST-10) is displayed
      expect(find.byType(AddToCartSheet), findsOneWidget);
      expect(find.text(testProduct.name.toUpperCase()), findsOneWidget);
      expect(find.text('Rs.130'), findsNWidgets(2));
    });

    testWidgets('Scanning unknown barcode shows Product Not Found dialog', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockTestProductRepository({}); // Empty inventory

      await tester.pumpWidget(
        MaterialApp(
          home: ScanScreen(
            enableSimulation: true,
            animateLaser: false,
            productRepository: mockRepo,
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Tap simulate scan button
      await tester.tap(find.text('Simulate Shan Biryani Scan'));
      await tester.pumpAndSettle();

      // Expect Product Not Found alert dialog
      expect(find.text('Product Not Found'), findsOneWidget);
      expect(find.textContaining('Barcode "8964000101114" is not registered in the store catalog'), findsOneWidget);

      // Dismiss dialog
      await tester.tap(find.text('OK'));
      await tester.pumpAndSettle();

      expect(find.text('Product Not Found'), findsNothing);
    });

    testWidgets('Submitting barcode via Manual Barcode Sheet looks up product and opens AddToCartSheet', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockTestProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: ScanScreen(
            enableSimulation: true,
            animateLaser: false,
            productRepository: mockRepo,
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Open Manual Entry
      await tester.tap(find.text('Enter Manually'));
      await tester.pumpAndSettle();

      // Type Shan Biryani barcode: 8964000101114
      const digits = ['8', '9', '6', '4', '0', '0', '0', '1', '0', '1', '1', '1', '4'];
      for (final d in digits) {
        await tester.tap(find.widgetWithText(InkWell, d));
        await tester.pump();
      }
      await tester.pumpAndSettle();

      // Submit barcode
      await tester.tap(find.text('Submit Barcode'));
      await tester.pumpAndSettle();

      // AddToCartSheet should be visible
      expect(find.byType(AddToCartSheet), findsOneWidget);
      expect(find.text(testProduct.name.toUpperCase()), findsOneWidget);
      expect(find.text('Rs.130'), findsNWidgets(2));
    });
  });
}
