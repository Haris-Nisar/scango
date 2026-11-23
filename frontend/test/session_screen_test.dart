import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/features/catalog/data/models/product_model.dart';
import 'package:scango/features/catalog/data/repositories/product_repository.dart';
import 'package:scango/features/navigation/presentation/screens/main_navigation_shell.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/data/repositories/session_repository.dart';
import 'package:scango/features/session/presentation/bloc/session_bloc.dart';
import 'package:scango/features/session/presentation/bloc/session_event.dart';
import 'package:scango/features/session/presentation/bloc/session_state.dart';
import 'package:scango/features/session/presentation/screens/session_screen.dart';

class MockSessionTestProductRepository implements ProductRepository {
  @override
  Future<List<ProductModel>> getProducts({
    String? query,
    String? category,
    int limit = 20,
    int offset = 0,
  }) async {
    return [
      const ProductModel(
        barcode: '8964000101114',
        name: 'Shan Biryani Masala 50g',
        category: 'Spices',
        price: 130.0,
        unit: 'pack',
      ),
    ];
  }

  @override
  Future<List<String>> getCategories() async => ['All', 'Spices'];

  @override
  Future<ProductModel?> getProductByBarcode(String barcode) async => null;
}

void main() {
  group('Shopping Session BLoC & State Machine Tests (SG-020)', () {
    test('SessionBloc emits SessionActive on SessionStartRequested', () async {
      final repository = DefaultSessionRepository();
      final bloc = SessionBloc(sessionRepository: repository);

      expect(bloc.state, isA<SessionInitial>());

      bloc.add(const SessionStartRequested(storeId: 'store_isb_f7'));

      await expectLater(
        bloc.stream,
        emitsInOrder([
          isA<SessionLoading>(),
          predicate<SessionState>((state) {
            if (state is! SessionActive) return false;
            return state.session.status == 'ACTIVE' &&
                state.session.sessionId.startsWith('SE-');
          }),
        ]),
      );

      await bloc.close();
    });

    test('SessionBloc emits SessionInactive on SessionCancelRequested', () async {
      final repository = DefaultSessionRepository();
      final session = await repository.startSession();
      final bloc = SessionBloc(sessionRepository: repository);

      bloc.add(SessionCancelRequested(
        sessionId: session.sessionId,
        reason: 'USER_CANCELLED',
      ));

      await expectLater(
        bloc.stream,
        emitsInOrder([
          isA<SessionLoading>(),
          isA<SessionInactive>(),
        ]),
      );

      await bloc.close();
    });
  });

  group('SessionScreen (CUST-07: UI/Mobile/Session Start.png) Widget Tests', () {
    late SessionRepository mockRepository;
    late SessionBloc sessionBloc;
    final testSession = SessionModel(
      sessionId: 'SE-233689-AU',
      customerUid: 'cust_salman_101',
      customerName: 'Muhammad Salman',
      storeId: 'store_isb_f7',
      status: 'ACTIVE',
      subtotal: 0.0,
      taxAmount: 0.0,
      totalAmount: 0.0,
      items: const [],
      startTime: DateTime(2026, 11, 23, 10, 45),
    );

    setUp(() {
      mockRepository = DefaultSessionRepository(initialSession: testSession);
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

    testWidgets('Renders all CUST-07 elements: Navy Header, Ready to Shop, Empty Cart & End Session', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(createTestWidget(SessionScreen(initialSession: testSession)));
      await tester.pumpAndSettle();

      // Top Bar & Location
      expect(find.text('Shopping Session'), findsOneWidget);
      expect(find.text('Sector F-7, Islamabad'), findsOneWidget);

      // Navy Header Card
      expect(find.text('ACTIVE SESSION'), findsOneWidget);
      expect(find.text('Session ID'), findsOneWidget);
      expect(find.text('SE-233689-AU'), findsOneWidget);
      expect(find.text('Muhammad Salman'), findsOneWidget);
      expect(find.text('0 Items in Cart'), findsOneWidget);

      // Ready to Shop Card
      expect(find.text('Ready to Shop'), findsOneWidget);
      expect(find.text('Scan product barcodes in-store to add items'), findsOneWidget);
      expect(find.text('Scan Product'), findsOneWidget);

      // Empty Cart Card
      expect(find.text('Your Cart is Empty now!'), findsOneWidget);
      expect(find.text('Scan your First Product to get started with seamless self-checkout.'), findsOneWidget);

      // End Session Button
      expect(find.text('End Session'), findsOneWidget);
    });

    testWidgets('Tapping End Session shows confirmation alert dialog', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(createTestWidget(SessionScreen(initialSession: testSession)));
      await tester.pumpAndSettle();

      final endButton = find.text('End Session');
      await tester.ensureVisible(endButton);
      await tester.tap(endButton);
      await tester.pumpAndSettle();

      // Dialog contents
      expect(find.text('End Session?'), findsOneWidget);
      expect(find.text('Are you sure you want to end this shopping session? Any scanned items will be cleared and the session will be cancelled.'), findsOneWidget);
      expect(find.text('Keep Shopping'), findsOneWidget);

      // Dismiss dialog
      await tester.tap(find.text('Keep Shopping'));
      await tester.pumpAndSettle();

      expect(find.text('End Session?'), findsNothing);
    });

    testWidgets('Tapping Scan Product triggers callback', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      bool scanTapped = false;
      await tester.pumpWidget(createTestWidget(SessionScreen(
        initialSession: testSession,
        onScanProductTap: () {
          scanTapped = true;
        },
      )));
      await tester.pumpAndSettle();

      await tester.tap(find.text('Scan Product'));
      await tester.pumpAndSettle();

      expect(scanTapped, isTrue);
    });
  });

  group('MainNavigationShell Session Integration Tests (CUST-06 -> CUST-07)', () {
    testWidgets('Center FAB click opens Session Pop-Up modal sheet and starts session', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final sessionRepo = DefaultSessionRepository();
      final productRepo = MockSessionTestProductRepository();

      await tester.pumpWidget(MaterialApp(
        home: MainNavigationShell(
          sessionRepository: sessionRepo,
          productRepository: productRepo,
        ),
      ));
      await tester.pumpAndSettle();

      // Center FAB
      final fabFinder = find.byType(FloatingActionButton);
      expect(fabFinder, findsOneWidget);

      await tester.tap(fabFinder);
      await tester.pumpAndSettle();

      // Modal Sheet (CUST-06)
      expect(find.text('Begin Shopping Session'), findsOneWidget);
      expect(find.text('Start Session Now'), findsOneWidget);
      expect(find.text('Cancel'), findsOneWidget);

      // Tap Start Session Now
      await tester.tap(find.text('Start Session Now'));
      await tester.pumpAndSettle();

      // Should transition to SessionScreen (CUST-07)
      expect(find.text('Shopping Session'), findsOneWidget);
      expect(find.text('ACTIVE SESSION'), findsOneWidget);
      expect(find.text('Ready to Shop'), findsOneWidget);
      expect(find.text('Your Cart is Empty now!'), findsOneWidget);
    });
  });
}
