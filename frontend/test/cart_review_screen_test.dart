import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/data/repositories/session_repository.dart';
import 'package:scango/features/session/presentation/bloc/session_bloc.dart';
import 'package:scango/features/session/presentation/bloc/session_event.dart';
import 'package:scango/features/session/presentation/bloc/session_state.dart';
import 'package:scango/features/session/presentation/screens/cart_review_screen.dart';

void main() {
  group('CartReviewScreen (Screen CUST-13: UI/Mobile/Checkout.png) Widget Tests', () {
    late SessionRepository mockRepository;
    late SessionBloc sessionBloc;
    late SessionModel sessionWithItems;
    late SessionModel emptySession;

    setUp(() {
      sessionWithItems = SessionModel(
        sessionId: 'SE-345678-AU',
        customerUid: 'cust_salman_101',
        customerName: 'Muhammad Salman',
        storeId: 'store_isb_f7',
        status: 'ACTIVE',
        startTime: DateTime.now().subtract(const Duration(minutes: 20)),
        subtotal: 1000.0,
        taxAmount: 180.0,
        totalAmount: 1180.0,
        items: const [
          SessionItemModel(
            barcode: '8961014111223',
            name: 'Shan Biryani Masala 50g',
            unitPrice: 150.0,
            quantity: 2,
            totalPrice: 300.0,
            taxRate: 0.18,
            unit: 'pack',
            category: 'Spices',
            notes: 'Extra spicy',
          ),
          SessionItemModel(
            barcode: '8961014222334',
            name: 'Tapal Danedar Black Tea 400g',
            unitPrice: 700.0,
            quantity: 1,
            totalPrice: 700.0,
            taxRate: 0.18,
            unit: 'box',
            category: 'Beverages',
          ),
        ],
      );

      emptySession = const SessionModel(
        sessionId: 'SE-345678-AU',
        customerUid: 'cust_salman_101',
        customerName: 'Muhammad Salman',
        status: 'ACTIVE',
        items: [],
      );

      mockRepository = DefaultSessionRepository(initialSession: sessionWithItems);
      sessionBloc = SessionBloc(sessionRepository: mockRepository);
    });

    tearDown(() {
      sessionBloc.close();
    });

    Widget createTestWidget(Widget child) {
      return MaterialApp(
        home: BlocProvider<SessionBloc>.value(
          value: sessionBloc,
          child: child,
        ),
      );
    }

    testWidgets('renders all CUST-13 items, cards, steppers, summary, and sticky checkout bar',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        createTestWidget(
          CartReviewScreen(initialSession: sessionWithItems),
        ),
      );
      await tester.pumpAndSettle();

      // AppBar title & session ID
      expect(find.text('Shopping Cart'), findsOneWidget);
      expect(find.text('SE-345678-AU'), findsOneWidget);

      // Top list counter
      expect(find.text('Cart Items (3)'), findsOneWidget);
      expect(find.text('2 Products'), findsOneWidget);

      // Product Item Cards
      expect(find.text('Shan Biryani Masala 50g'), findsOneWidget);
      expect(find.text('PKR 150 / pack'), findsOneWidget);
      expect(find.text('Note: Extra spicy'), findsOneWidget);
      expect(find.text('PKR 300'), findsOneWidget);

      expect(find.text('Tapal Danedar Black Tea 400g'), findsOneWidget);
      expect(find.text('PKR 700 / box'), findsOneWidget);
      expect(find.text('PKR 700'), findsOneWidget);

      // Order Summary Card
      expect(find.text('Order Summary'), findsOneWidget);
      expect(find.text('Subtotal'), findsOneWidget);
      expect(find.text('PKR 1000'), findsOneWidget);
      expect(find.text('FBR GST (18%)'), findsOneWidget);
      expect(find.text('PKR 180'), findsOneWidget);
      expect(find.text('Total Amount'), findsOneWidget);
      expect(find.text('PKR 1180'), findsOneWidget);

      // Secondary Action Buttons
      expect(find.text('Clear Cart'), findsOneWidget);
      expect(find.text('End Session'), findsOneWidget);

      // Sticky Bottom Checkout Bar
      expect(find.text('Checkout (PKR 1180)'), findsOneWidget);
    });

    testWidgets('tapping delete (X) on item opens confirmation dialog and can be cancelled',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        createTestWidget(
          CartReviewScreen(initialSession: sessionWithItems),
        ),
      );
      await tester.pumpAndSettle();

      // Find remove (X) icon buttons on item cards
      final removeButtons = find.byTooltip('Remove Item');
      expect(removeButtons, findsNWidgets(2));

      // Tap first remove button
      await tester.tap(removeButtons.first);
      await tester.pumpAndSettle();

      // Confirmation dialog should be visible
      expect(find.text('Remove Item?'), findsOneWidget);
      expect(find.text('Remove "Shan Biryani Masala 50g" from your shopping cart?'), findsOneWidget);

      // Cancel removal
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();

      // Dialog dismissed, items intact
      expect(find.text('Remove Item?'), findsNothing);
      expect(find.text('Shan Biryani Masala 50g'), findsOneWidget);
    });

    testWidgets('tapping Clear Cart opens dialog and can be cancelled',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        createTestWidget(
          CartReviewScreen(initialSession: sessionWithItems),
        ),
      );
      await tester.pumpAndSettle();

      // Tap Clear Cart action button
      await tester.tap(find.text('Clear Cart'));
      await tester.pumpAndSettle();

      // Confirmation alert dialog appears
      expect(find.text('Clear Cart?'), findsOneWidget);
      expect(
        find.text('Are you sure you want to remove all items from your shopping basket? This cannot be undone.'),
        findsOneWidget,
      );

      // Tap "Keep Items" to dismiss
      await tester.tap(find.text('Keep Items'));
      await tester.pumpAndSettle();

      expect(find.text('Clear Cart?'), findsNothing);
      expect(find.text('Shan Biryani Masala 50g'), findsOneWidget);
    });

    testWidgets('tapping End Session opens confirmation dialog and can be cancelled',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        createTestWidget(
          CartReviewScreen(initialSession: sessionWithItems),
        ),
      );
      await tester.pumpAndSettle();

      // Tap End Session action button
      await tester.tap(find.text('End Session'));
      await tester.pumpAndSettle();

      // Confirmation alert dialog appears
      expect(find.text('End Session?'), findsOneWidget);
      expect(
        find.text('Ending your session will clear all items and cancel the current shopping session.'),
        findsOneWidget,
      );

      // Tap "Cancel" to dismiss
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();

      expect(find.text('End Session?'), findsNothing);
    });

    testWidgets('tapping Checkout triggers onCheckout callback',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      bool checkoutTriggered = false;

      await tester.pumpWidget(
        createTestWidget(
          CartReviewScreen(
            initialSession: sessionWithItems,
            onCheckout: () {
              checkoutTriggered = true;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Tap sticky checkout button
      await tester.tap(find.text('Checkout (PKR 1180)'));
      await tester.pumpAndSettle();

      expect(checkoutTriggered, isTrue);
    });

    testWidgets('renders empty cart state when session items list is empty',
        (tester) async {
      bool scanTriggered = false;

      await tester.pumpWidget(
        createTestWidget(
          CartReviewScreen(
            initialSession: emptySession,
            onScanProduct: () {
              scanTriggered = true;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Your Cart is Empty'), findsOneWidget);
      expect(
        find.text('You have no items in your shopping basket. Scan barcodes in-store to add products.'),
        findsOneWidget,
      );

      // Tap Scan Products
      await tester.tap(find.text('Scan Products'));
      await tester.pumpAndSettle();

      expect(scanTriggered, isTrue);
    });

    test('SessionBloc handles SessionUpdateItemQuantityRequested delta increment', () async {
      sessionBloc.emit(SessionActive(sessionWithItems));

      final expectation = expectLater(
        sessionBloc.stream,
        emits(
          predicate<SessionState>((state) {
            if (state is SessionActive) {
              final item = state.session.items.firstWhere(
                (it) => it.barcode == '8961014111223',
              );
              return item.quantity == 3 &&
                  state.session.itemCount == 4 &&
                  state.session.subtotal == 1150.0;
            }
            return false;
          }),
        ),
      );

      sessionBloc.add(
        const SessionUpdateItemQuantityRequested(
          sessionId: 'SE-345678-AU',
          barcode: '8961014111223',
          delta: 1,
        ),
      );

      await expectation;
    });

    test('SessionBloc handles SessionUpdateItemQuantityRequested item removal', () async {
      sessionBloc.emit(SessionActive(sessionWithItems));

      final expectation = expectLater(
        sessionBloc.stream,
        emits(
          predicate<SessionState>((state) {
            if (state is SessionActive) {
              final hasBiryani = state.session.items.any(
                (it) => it.barcode == '8961014111223',
              );
              return !hasBiryani &&
                  state.session.items.length == 1 &&
                  state.session.itemCount == 1;
            }
            return false;
          }),
        ),
      );

      sessionBloc.add(
        const SessionUpdateItemQuantityRequested(
          sessionId: 'SE-345678-AU',
          barcode: '8961014111223',
          quantity: 0,
        ),
      );

      await expectation;
    });

    test('SessionBloc handles SessionClearCartRequested correctly', () async {
      // Emit initial active session with items
      sessionBloc.emit(SessionActive(sessionWithItems));

      final expectation = expectLater(
        sessionBloc.stream,
        emits(
          predicate<SessionState>((state) {
            if (state is SessionActive) {
              return state.session.items.isEmpty &&
                  state.session.itemCount == 0 &&
                  state.session.subtotal == 0.0 &&
                  state.session.totalAmount == 0.0;
            }
            return false;
          }),
        ),
      );

      // Dispatch Clear Cart event
      sessionBloc.add(
        const SessionClearCartRequested(sessionId: 'SE-345678-AU'),
      );

      await expectation;
    });
  });
}
