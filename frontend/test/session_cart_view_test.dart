import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/data/repositories/session_repository.dart';
import 'package:scango/features/session/presentation/bloc/session_bloc.dart';
import 'package:scango/features/session/presentation/bloc/session_event.dart';
import 'package:scango/features/session/presentation/bloc/session_state.dart';
import 'package:scango/features/session/presentation/screens/session_screen.dart';
import 'package:scango/features/session/presentation/widgets/add_to_cart_confirmation_dialog.dart';

void main() {
  group('AddToCartConfirmationDialog Widget Tests (Screen CUST-11)', () {
    testWidgets('renders checkmark, title, and formatted quantity with product name',
        (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: AddToCartConfirmationDialog(
              productName: 'Shan Biryani Masala 50g',
              quantity: 2,
              autoDismissDuration: Duration(seconds: 10), // long timer for test
            ),
          ),
        ),
      );

      // Verify navy checkmark icon
      expect(find.byIcon(Icons.check_rounded), findsOneWidget);

      // Verify title
      expect(find.text('Added to Cart'), findsOneWidget);

      // Verify subtitle with quantity and name
      expect(find.text('2 x Shan Biryani Masala 50g'), findsOneWidget);

      // Verify subtle hint text
      expect(find.text('Returning to shopping session...'), findsOneWidget);
    });

    testWidgets('auto-dismisses and invokes onDismissed after specified duration',
        (tester) async {
      bool dismissed = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Builder(
              builder: (context) => ElevatedButton(
                onPressed: () {
                  showDialog(
                    context: context,
                    builder: (_) => AddToCartConfirmationDialog(
                      productName: 'Tapal Danedar 400g',
                      quantity: 1,
                      autoDismissDuration: const Duration(milliseconds: 500),
                      onDismissed: () {
                        dismissed = true;
                      },
                    ),
                  );
                },
                child: const Text('Open Dialog'),
              ),
            ),
          ),
        ),
      );

      // Open dialog
      await tester.tap(find.text('Open Dialog'));
      // Pump initial frame of dialog without waiting for timer to expire
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));

      expect(find.text('Added to Cart'), findsOneWidget);
      expect(dismissed, isFalse);

      // Advance time beyond 500ms to fire auto-dismiss timer
      await tester.pump(const Duration(milliseconds: 500));
      await tester.pumpAndSettle();

      // Dialog should now be dismissed
      expect(find.text('Added to Cart'), findsNothing);
      expect(dismissed, isTrue);
    });
  });

  group('SessionScreen with Items (Screen CUST-12 Cart with item)', () {
    late SessionRepository mockRepository;
    late SessionBloc sessionBloc;
    late SessionModel sessionWithItems;

    setUp(() {
      sessionWithItems = SessionModel(
        sessionId: 'SE-987654-AU',
        customerUid: 'cust_usman_401',
        customerName: 'Usman Tariq',
        storeId: 'store_isb_f6',
        status: 'ACTIVE',
        startTime: DateTime.now().subtract(const Duration(minutes: 15)),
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
            category: 'Spices & Recipe Mixes',
          ),
          SessionItemModel(
            barcode: '8961014222334',
            name: 'Tapal Danedar Black Tea 400g',
            unitPrice: 700.0,
            quantity: 1,
            totalPrice: 700.0,
            taxRate: 0.18,
            category: 'Beverages',
          ),
        ],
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

    testWidgets('renders Cart Summary Card with correct items, subtotal, GST, and total',
        (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      bool viewCartTapped = false;

      await tester.pumpWidget(
        createTestWidget(
          SessionScreen(
            initialSession: sessionWithItems,
            onViewCartTap: () {
              viewCartTapped = true;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Verify Session ID Header is rendered
      expect(find.text('SE-987654-AU'), findsOneWidget);
      expect(find.text('Usman Tariq'), findsOneWidget);

      // Verify Empty Cart illustration is NOT rendered
      expect(find.text('Your Cart is Empty now!'), findsNothing);

      // Verify Cart Summary Card
      expect(find.text('Cart Summary'), findsOneWidget);
      expect(find.text('3 Items'), findsOneWidget);
      expect(find.text('Subtotal'), findsOneWidget);
      expect(find.text('PKR 1000'), findsOneWidget);
      expect(find.text('FBR GST (18%)'), findsOneWidget);
      expect(find.text('PKR 180'), findsOneWidget);
      expect(find.text('Total Amount'), findsOneWidget);
      expect(find.text('PKR 1180'), findsOneWidget);

      // Verify View Cart action button
      final viewCartButton = find.text('View Cart (3)');
      expect(viewCartButton, findsOneWidget);

      // Tap View Cart button
      await tester.tap(viewCartButton);
      await tester.pumpAndSettle();

      expect(viewCartTapped, isTrue);
    });

    test('SessionBloc handles SessionAddItemRequested correctly', () async {
      // Setup expectation before adding event
      final expectation = expectLater(
        sessionBloc.stream,
        emits(
          predicate<SessionState>((state) {
            if (state is SessionActive) {
              final updatedItem = state.session.items.firstWhere(
                (item) => item.barcode == '8961014111223',
              );
              return updatedItem.quantity == 3 &&
                  state.session.itemCount == 4 &&
                  state.session.subtotal == 1150.0;
            }
            return false;
          }),
        ),
      );

      // Dispatch Add Item event
      sessionBloc.add(
        const SessionAddItemRequested(
          sessionId: 'SE-987654-AU',
          barcode: '8961014111223', // Existing item -> increases qty from 2 to 3
          quantity: 1,
          productName: 'Shan Biryani Masala 50g',
        ),
      );

      await expectation;
    });

    test('SessionBloc handles SessionUpdateItemQuantityRequested removal', () async {
      // Setup expectation before adding event
      final expectation = expectLater(
        sessionBloc.stream,
        emits(
          predicate<SessionState>((state) {
            if (state is SessionActive) {
              final hasTapal = state.session.items.any(
                (item) => item.barcode == '8961014222334',
              );
              return !hasTapal &&
                  state.session.items.length == 1 &&
                  state.session.itemCount == 2;
            }
            return false;
          }),
        ),
      );

      // Dispatch update quantity with 0 -> should remove item
      sessionBloc.add(
        const SessionUpdateItemQuantityRequested(
          sessionId: 'SE-987654-AU',
          barcode: '8961014222334', // Tapal Danedar
          quantity: 0,
        ),
      );

      await expectation;
    });
  });
}
