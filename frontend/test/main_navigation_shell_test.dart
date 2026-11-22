import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/catalog/data/models/product_model.dart';
import 'package:scango/features/catalog/data/repositories/product_repository.dart';
import 'package:scango/features/navigation/presentation/screens/main_navigation_shell.dart';
import 'package:scango/features/navigation/presentation/screens/tab_screens.dart';
import 'package:scango/features/profile/presentation/screens/profile_screen.dart';
import 'package:scango/features/navigation/presentation/widgets/custom_bottom_nav_bar.dart';

class MockNavProductRepository implements ProductRepository {
  @override
  Future<List<ProductModel>> getProducts({String? query, String? category, int limit = 20, int offset = 0}) async {
    return [
      const ProductModel(
        barcode: '8964000101114',
        name: 'Shan Biryani Masala 50g',
        category: 'Spices',
        price: 130.0,
      ),
    ];
  }

  @override
  Future<List<String>> getCategories() async {
    return ['All', 'Spices'];
  }

  @override
  Future<ProductModel?> getProductByBarcode(String barcode) async => null;
}

void main() {
  group('SG-016: CustomBottomNavBar Widget Tests', () {
    testWidgets('renders all 4 tabs, labels, and badges', (WidgetTester tester) async {
      int selectedTab = 0;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            bottomNavigationBar: CustomBottomNavBar(
              currentIndex: selectedTab,
              onTabSelected: (idx) => selectedTab = idx,
              onCenterActionTap: () {},
              cartBadgeCount: 3,
              unreadMessagesCount: 5,
            ),
          ),
        ),
      );

      // Verify labels
      expect(find.text('Home'), findsOneWidget);
      expect(find.text('Messages'), findsOneWidget);
      expect(find.text('Cart'), findsOneWidget);
      expect(find.text('Profile'), findsOneWidget);

      // Verify badges
      expect(find.text('5'), findsOneWidget); // unread messages
      expect(find.text('3'), findsOneWidget); // cart count

      // Tap on Cart (index 3)
      await tester.tap(find.text('Cart'));
      expect(selectedTab, 3);

      // Tap on Messages (index 1)
      await tester.tap(find.text('Messages'));
      expect(selectedTab, 1);
    });
  });

  group('SG-016: MainNavigationShell Screen & Tab Navigation Tests', () {
    testWidgets('initializes on Home tab and renders center FAB', (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockNavProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: MainNavigationShell(
            productRepository: mockRepo,
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Home Screen content
      expect(find.text('Happy Mart'), findsOneWidget);
      expect(find.text('Sector F-7, Islamabad'), findsOneWidget);

      // Center FAB
      expect(find.byType(FloatingActionButton), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(FloatingActionButton),
          matching: find.byIcon(Icons.qr_code_scanner_rounded),
        ),
        findsOneWidget,
      );
    });

    testWidgets('switching tabs navigates between Home, Messages, Cart, and Profile views',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockNavProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: MainNavigationShell(
            productRepository: mockRepo,
          ),
        ),
      );
      await tester.pumpAndSettle();

      // 1. Switch to Messages Tab (index 1)
      await tester.tap(find.text('Messages'));
      await tester.pumpAndSettle();
      expect(find.byType(MessagesTabScreen), findsOneWidget);
      expect(find.text('Notifications & Messages'), findsOneWidget);
      expect(find.text('Weekend Super Saver!'), findsOneWidget);

      // 2. Switch to Cart Tab (index 3)
      await tester.tap(find.text('Cart'));
      await tester.pumpAndSettle();
      expect(find.byType(CartTabScreen), findsOneWidget);
      expect(find.text('Active Shopping Cart'), findsOneWidget);
      expect(find.text('Your Cart is Empty'), findsOneWidget);

      // 3. Switch to Profile Tab (index 4)
      await tester.tap(find.text('Profile'));
      await tester.pumpAndSettle();
      expect(find.byType(ProfileScreen), findsOneWidget);
      expect(find.text('My Account & History'), findsOneWidget);
      expect(find.text('Salman Ahmed'), findsOneWidget);

      // 4. Switch back to Home (index 0)
      await tester.tap(find.text('Home'));
      await tester.pumpAndSettle();
      expect(find.text('Happy Mart'), findsOneWidget);
    });

    testWidgets('tapping center FAB launches Session Start Confirmation modal',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final mockRepo = MockNavProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: MainNavigationShell(
            productRepository: mockRepo,
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Tap center FAB
      await tester.tap(find.byType(FloatingActionButton));
      await tester.pumpAndSettle();

      // Verify modal popped up
      expect(find.text('Begin Shopping Session'), findsOneWidget);
      expect(find.text('Start Session Now'), findsOneWidget);
      expect(find.text('Cancel'), findsOneWidget);

      // Tap Cancel to dismiss
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();

      expect(find.text('Begin Shopping Session'), findsNothing);
    });

    testWidgets('custom onStartSessionTap callback is invoked when provided',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      bool sessionTriggered = false;
      final mockRepo = MockNavProductRepository();

      await tester.pumpWidget(
        MaterialApp(
          home: MainNavigationShell(
            productRepository: mockRepo,
            onStartSessionTap: () {
              sessionTriggered = true;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byType(FloatingActionButton));
      await tester.pumpAndSettle();

      expect(sessionTriggered, true);
    });
  });
}
