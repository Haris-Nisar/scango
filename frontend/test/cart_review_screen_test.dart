import 'dart:async';
import 'support/session_gateway.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/data/repositories/session_repository.dart';
import 'package:scango/features/session/presentation/bloc/session_bloc.dart';
import 'package:scango/features/session/presentation/bloc/session_event.dart';
import 'package:scango/features/session/presentation/bloc/session_state.dart';
import 'package:scango/features/payment/presentation/screens/cash_checkout_screen.dart';
import 'package:scango/features/payment/presentation/screens/payment_method_screen.dart';
import 'package:scango/features/session/presentation/screens/cart_review_screen.dart';

import 'package:scango/features/session/presentation/screens/session_screen.dart';

class _SlowCartRepository extends Fake implements SessionRepository {
  final writes = <int>[];
  final replies = <Completer<SessionModel>>[];

  @override
  Future<SessionModel> updateItemQuantity(String sessionId, {
    required String barcode, int? quantity, int? delta, String? notes,
  }) {
    writes.add(quantity!);
    final reply = Completer<SessionModel>();
    replies.add(reply);
    return reply.future;
  }
}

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
        taxAmount: 0,
        totalAmount: 1000.0,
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

      mockRepository = sessionGateway(initialSession: sessionWithItems);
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

    testWidgets('Proceed to checkout opens the editable Shopping Cart with the session totals',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        createTestWidget(
          SessionScreen(initialSession: sessionWithItems),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Proceed to checkout'));
      await tester.pumpAndSettle();

      for (final label in ['Shopping Cart', 'SHAN BIRYANI MASALA 50G', 'TAPAL DANEDAR BLACK TEA 400G',
        'Rs.150', 'Rs.700', 'Subtotal', 'Total', 'Clear Cart', 'End Session', 'Checkout']) {
        expect(find.text(label), findsOneWidget);
      }
    });

    testWidgets('rapid quantity taps update totals before the server replies', (tester) async {
      final slow = _SlowCartRepository();
      await tester.pumpWidget(MaterialApp(home: BlocProvider(
        create: (_) => SessionBloc(sessionRepository: slow),
        child: CartReviewScreen(initialSession: sessionWithItems),
      )));
      final plus = find.byIcon(Icons.add_rounded).first;
      final minus = find.byIcon(Icons.remove_rounded).first;
      for (final button in [plus, plus, plus, minus]) {
        await tester.tap(button);
        await tester.pump();
      }
      expect(find.text('4'), findsOneWidget);
      expect(find.text('(Rs.1300)'), findsOneWidget);
      expect(find.text('Saving cart...'), findsOneWidget);
      expect(slow.writes, [3]);
      final barcode = sessionWithItems.items.first.barcode;
      slow.replies.first.complete(sessionWithItems.previewQuantities({barcode: 3}));
      await tester.pump();
      expect(find.text('4'), findsOneWidget);
      expect(slow.writes, [3, 4]);
      slow.replies.last.completeError(StateError('Quantity unavailable'));
      await tester.pumpAndSettle();
      expect(find.text('3'), findsOneWidget);
      expect(find.text('(Rs.1150)'), findsOneWidget);
      expect(find.text('Checkout'), findsOneWidget);
      expect(find.textContaining('Quantity unavailable'), findsOneWidget);
    });

    testWidgets('editing quantity updates the cart and checkout total', (tester) async {
      await tester.pumpWidget(createTestWidget(CartReviewScreen(initialSession: sessionWithItems)));
      await tester.tap(find.byTooltip('Edit quantity').first);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextFormField), '4');
      await tester.tap(find.text('Update'));
      await tester.pumpAndSettle();
      await tester.runAsync(() async {
        bool saved(SessionState state) => state is SessionActive && !state.savingQuantities;
        if (!saved(sessionBloc.state)) {
          await sessionBloc.stream.firstWhere(saved).timeout(const Duration(seconds: 5));
        }
      });
      await tester.pumpAndSettle();
      expect(find.text('4'), findsOneWidget);
      expect(find.text('Rs.1300'), findsNWidgets(2));
      expect(find.text('(Rs.1300)'), findsOneWidget);
      expect((sessionBloc.state as SessionActive).session.items.first.quantity, 4);
      expect(find.byTooltip('Scan another product'), findsOneWidget);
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
      final removeButtons = find.byKey(const Key('remove-8961014111223'));
      expect(removeButtons, findsOneWidget);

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
      expect(find.text('SHAN BIRYANI MASALA 50G'), findsOneWidget);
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
      expect(find.text('Clear Shopping Cart?'), findsOneWidget);
      expect(
        find.text('Are you sure you want to remove all items from your shopping basket?'),
        findsOneWidget,
      );

      // Tap "Keep Items" to dismiss
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();

      expect(find.text('Clear Shopping Cart?'), findsNothing);
      expect(find.text('SHAN BIRYANI MASALA 50G'), findsOneWidget);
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
        find.text('Are you sure you want to end your current shopping session?'),
        findsOneWidget,
      );

      // Keep shopping and dismiss the confirmation.
      await tester.tap(find.text('Keep Shopping'));
      await tester.pumpAndSettle();

      expect(find.text('End Session?'), findsNothing);
    });

    Future<void> proceedThroughCheckout(WidgetTester tester) async {
      await tester.tap(find.text('Checkout'));
      await tester.pumpAndSettle();
      expect(find.text('Total: Rs.1000'), findsOneWidget);
      await tester.tap(find.text('Continue'));
      await tester.pumpAndSettle();
      expect(find.text('Receipt Generated Successfully'), findsOneWidget);
      await tester.pump(const Duration(seconds: 1));
      await tester.pumpAndSettle();
    }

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

      await proceedThroughCheckout(tester);

      expect(checkoutTriggered, isTrue);
    });

    testWidgets('shows net subtotal, included tax and the authoritative payable total',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final taxedSession = sessionWithItems.copyWith(
        subtotal: 1200.0,
        taxAmount: 216.0,
        totalAmount: 1416.0,
      );

      await tester.pumpWidget(
        createTestWidget(
          CartReviewScreen(initialSession: taxedSession),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Rs.1200'), findsOneWidget);
      expect(find.text('Included tax: Rs.216'), findsOneWidget);
      expect(find.text('Rs.1416'), findsOneWidget);
      expect(find.text('(Rs.1416)'), findsOneWidget);
    });

    testWidgets('tapping Payment at Cashier Counter navigates to CashCheckoutScreen',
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

      await proceedThroughCheckout(tester);
      expect(find.text('Pending payment'), findsOneWidget);
      await tester.tap(find.text('Cash or physical card'));
      await tester.pumpAndSettle();

      expect(find.byType(CashCheckoutScreen), findsOneWidget);
      expect(find.text('Pay at the counter'), findsOneWidget);
    });

    testWidgets('tapping Online Payment navigates to PaymentMethodScreen',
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

      await proceedThroughCheckout(tester);
      expect(find.text('Pending payment'), findsOneWidget);
      await tester.tap(find.text('Online Pay'));
      await tester.pumpAndSettle();

      expect(find.byType(PaymentMethodScreen), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(PaymentMethodScreen),
          matching: find.text('Session: ${sessionWithItems.sessionId}'),
        ),
        findsOneWidget,
      );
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
        find.text('You have no items in your shopping cart. Scan barcodes to add items.'),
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
        sessionBloc.stream.where((s) => s is SessionActive && !s.savingQuantities),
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
