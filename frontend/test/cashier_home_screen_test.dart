import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/cashier/data/repositories/cashier_repository.dart';
import 'package:scango/features/cashier/presentation/screens/cashier_home_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';

class MockCashierRepository implements CashierRepository {
  bool shouldFail = false;
  String failureCode = 'SESSION_NOT_FOUND';

  @override
  Future<SessionModel> lookupSession(String query) async {
    if (shouldFail || query.contains('INVALID')) {
      throw Exception('[$failureCode] No shopping session found matching "$query"');
    }

    return SessionModel(
      sessionId: query.startsWith('SE-') ? query : 'SE-$query-AU',
      customerUid: 'cust_salman_101',
      customerName: 'Muhammad Salman',
      status: 'PENDING_PAYMENT',
      subtotal: 2144.07,
      taxAmount: 385.93,
      totalAmount: 2530.00,
      currency: 'PKR',
      isLocked: true,
      items: const [
        SessionItemModel(
          barcode: '8964000100117',
          name: 'Tapal Danedar Tea 400g',
          unitPrice: 590.0,
          quantity: 2,
          totalPrice: 1180.0,
        ),
      ],
      createdAt: DateTime.now().subtract(const Duration(minutes: 10)),
      endTime: DateTime.now(),
    );
  }

  @override
  Future<Map<String, dynamic>> verifyCashPayment({
    required String sessionId,
    required String otpCode,
    double? cashReceived,
  }) async {
    return {
      'session_id': sessionId,
      'status': 'PAID',
      'amount_settled': 2530.00,
      'cash_received': cashReceived ?? 2530.00,
      'change_returned': 0.0,
      'paid_at': DateTime.now().toIso8601String(),
    };
  }
}

void main() {
  late MockCashierRepository mockRepo;

  setUp(() {
    mockRepo = MockCashierRepository();
  });

  Widget createWidgetUnderTest({
    String userRole = 'CASHIER',
    void Function(SessionModel)? onSessionVerified,
  }) {
    return MaterialApp(
      home: CashierHomeScreen(
        repository: mockRepo,
        userRole: userRole,
        counterId: 'Counter #01',
        onSessionVerified: onSessionVerified,
      ),
    );
  }

  group('SG-038: Cashier Lookup Home Screen Tests', () {
    testWidgets('Renders header, workflow branding, and terminal identifier',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('Payment Verification'), findsOneWidget);
      expect(find.text('Cashier Workflow Management'), findsOneWidget);
      expect(find.text('Counter #01'), findsOneWidget);
      expect(find.text('Fast-Track Counter Workstation'), findsOneWidget);
    });

    testWidgets('Renders session ID input field and verify button',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_search_input')), findsOneWidget);
      expect(find.text('Session ID'), findsOneWidget);
      expect(find.text('Enter Session ID here...'), findsOneWidget);
      expect(find.byKey(const Key('verify_session_button')), findsOneWidget);
      expect(find.text('Verify'), findsOneWidget);
    });

    testWidgets('Shows validation error when verifying empty input',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      // Tap Verify with empty text
      await tester.tap(find.byKey(const Key('verify_session_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_error_alert')), findsOneWidget);
      expect(
        find.text('Please enter a Session ID or Cash OTP code'),
        findsOneWidget,
      );
    });

    testWidgets(
        'Successfully searches session ID and displays result summary card',
        (tester) async {
      SessionModel? capturedSession;

      await tester.pumpWidget(createWidgetUnderTest(
        onSessionVerified: (session) {
          capturedSession = session;
        },
      ));
      await tester.pumpAndSettle();

      // Enter session ID
      await tester.enterText(
        find.byKey(const Key('cashier_search_input')),
        '233689-SE',
      );
      await tester.pumpAndSettle();

      // Tap Verify
      await tester.tap(find.byKey(const Key('verify_session_button')));
      await tester.pumpAndSettle();

      // Verify result card rendered
      expect(find.byKey(const Key('cashier_session_result_card')), findsOneWidget);
      expect(find.text('Customer: Muhammad Salman'), findsOneWidget);
      expect(find.text('PKR 2530.00'), findsOneWidget);
      expect(find.text('PENDING_PAYMENT'), findsOneWidget);
      expect(capturedSession, isNotNull);
      expect(capturedSession!.totalAmount, 2530.00);
    });

    testWidgets('Displays error alert when session lookup fails',
        (tester) async {
      mockRepo.shouldFail = true;

      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('cashier_search_input')),
        'INVALID_999',
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('verify_session_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_error_alert')), findsOneWidget);
      expect(find.byKey(const Key('cashier_session_result_card')), findsNothing);
    });

    testWidgets('Clear button clears text field and error state',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('cashier_search_input')),
        '233689-SE',
      );
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('clear_search_button')), findsOneWidget);

      await tester.tap(find.byKey(const Key('clear_search_button')));
      await tester.pumpAndSettle();

      expect(
        find.descendant(
          of: find.byKey(const Key('cashier_search_input')),
          matching: find.text('233689-SE'),
        ),
        findsNothing,
      );
      expect(find.byKey(const Key('clear_search_button')), findsNothing);
    });

    testWidgets('Quick lookup chip populates search field and searches',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final chipFinder = find.byKey(const Key('quick_chip_233689-SE'));
      await tester.ensureVisible(chipFinder);
      await tester.pumpAndSettle();

      // Tap the quick suggestion chip
      await tester.tap(chipFinder);
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_session_result_card')), findsOneWidget);
      expect(find.text('Customer: Muhammad Salman'), findsOneWidget);
    });

    testWidgets('Enforces RBAC: displays Access Denied for unauthorized role',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest(userRole: 'CUSTOMER'));
      await tester.pumpAndSettle();

      expect(find.text('Access Denied'), findsOneWidget);
      expect(find.text('Cashier Terminal Locked'), findsOneWidget);
      expect(find.byKey(const Key('cashier_search_input')), findsNothing);
    });

    testWidgets('Allows STORE_MANAGER role to access cashier terminal',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest(userRole: 'STORE_MANAGER'));
      await tester.pumpAndSettle();

      expect(find.text('Payment Verification'), findsOneWidget);
      expect(find.byKey(const Key('cashier_search_input')), findsOneWidget);
    });
  });
}
