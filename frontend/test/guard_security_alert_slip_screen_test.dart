import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/guard/data/models/guard_feed_session.dart';
import 'package:scango/features/guard/data/models/guard_kpi_model.dart';
import 'package:scango/features/guard/data/repositories/guard_repository.dart';
import 'package:scango/features/guard/presentation/screens/guard_security_alert_slip_screen.dart';

class MockGuardRepository implements GuardRepository {
  @override
  Future<GuardKpiModel> getKpis() async => const GuardKpiModel();

  @override
  Future<List<GuardFeedSession>> getRecentSessions({
    String? statusFilter,
    String? searchQuery,
  }) async =>
      [];

  @override
  Stream<List<GuardFeedSession>> streamFeed() => const Stream.empty();

  @override
  Future<Map<String, dynamic>> verifyReceipt(String rawQrPayload) async => {};

  @override
  Future<Map<String, dynamic>> clearExit(String sessionId) async => {};
}

void main() {
  late MockGuardRepository mockRepo;

  setUp(() {
    mockRepo = MockGuardRepository();
  });

  final sampleAlertData = {
    'session_id': 'SE-233689-AU',
    'receipt_no': '233689-SE',
    'customer_name': 'Suspicious Customer',
    'total_amount': 5450.00,
    'status': 'UNPAID',
    'issued_at': '2026-05-19T13:30:00Z',
    'items': [
      {'name': 'Face Wash - Ponds', 'quantity': 2, 'price': 600.0},
      {'name': 'Shampoo - Dove', 'quantity': 1, 'price': 450.0},
      {'name': 'Toothpaste - Colgate', 'quantity': 2, 'price': 340.0},
      {'name': 'Oil - Dalda', 'quantity': 1, 'price': 3250.0},
      {'name': 'Kitchen-Kit', 'quantity': 1, 'price': 500.0},
      {'name': 'Hair Gel - Aloevera', 'quantity': 1, 'price': 600.0},
    ],
  };

  Widget createWidgetUnderTest({
    Map<String, dynamic>? data,
    VoidCallback? onPrint,
    VoidCallback? onDirectToCashier,
    VoidCallback? onClose,
  }) {
    return MaterialApp(
      home: GuardSecurityAlertSlipScreen(
        alertData: data ?? sampleAlertData,
        repository: mockRepo,
        onPrint: onPrint,
        onDirectToCashier: onDirectToCashier,
        onClose: onClose,
        enableHaptics: false,
      ),
    );
  }

  group('SG-043: Gate Guard Security Alert Slip (GUARD-04: Unpaid Bill Slip.png) Tests', () {
    testWidgets('Renders top bar with Session ID, Details pill, and Happy Mart brand',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_unpaid_session_id')), findsOneWidget);
      expect(find.text('233689-SE'), findsWidgets);
      expect(find.text('Session ID'), findsOneWidget);
      expect(find.text('Details'), findsOneWidget);
      expect(find.text('HAPPY MART'), findsWidgets);
    });

    testWidgets('Renders high-contrast red security warning banner',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_unpaid_security_banner')), findsOneWidget);
      expect(
        find.text('SECURITY ALERT: UNPAID MERCHANDISE'),
        findsOneWidget,
      );
      expect(
        find.text('Exit Turnstile Locked • Customer Directed to Cashier'),
        findsOneWidget,
      );
    });

    testWidgets('Renders thermal receipt card with header, products, and total amount',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_unpaid_thermal_receipt_no')), findsOneWidget);
      expect(find.text('Receipt No: 233689-SE'), findsOneWidget);
      expect(find.text('Face Wash - Ponds'), findsOneWidget);
      expect(find.text('Shampoo - Dove'), findsOneWidget);
      expect(find.text('Oil - Dalda'), findsOneWidget);
      expect(find.byKey(const Key('guard_unpaid_thermal_total_amount')), findsOneWidget);
      expect(find.text('Rs.5450'), findsWidgets);
      expect(find.text('Thank You For Shopping!'), findsOneWidget);
      expect(find.text('Visit Again'), findsOneWidget);
    });

    testWidgets('Renders Status, Amount, and Time detail cards with red borders',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('Status:'), findsOneWidget);
      expect(find.byKey(const Key('guard_unpaid_status_field')), findsOneWidget);
      expect(find.text('Unpaid'), findsOneWidget);

      expect(find.text('Amount:'), findsOneWidget);
      expect(find.byKey(const Key('guard_unpaid_amount_field')), findsOneWidget);

      expect(find.text('Time:'), findsOneWidget);
      expect(find.byKey(const Key('guard_unpaid_time_field')), findsOneWidget);
      expect(find.text('01:30 PM'), findsOneWidget);
    });

    testWidgets('Tapping red printer action button invokes onPrint callback',
        (tester) async {
      bool printCalled = false;
      await tester.pumpWidget(createWidgetUnderTest(
        onPrint: () {
          printCalled = true;
        },
      ));
      await tester.pumpAndSettle();

      final printButton = find.byKey(const Key('guard_unpaid_print_button'));
      expect(printButton, findsOneWidget);
      await tester.ensureVisible(printButton);
      await tester.pumpAndSettle();
      await tester.tap(printButton);
      await tester.pumpAndSettle();

      expect(printCalled, isTrue);
    });

    testWidgets('Tapping Direct Customer to Cashier invokes onDirectToCashier callback',
        (tester) async {
      bool directCalled = false;

      await tester.pumpWidget(createWidgetUnderTest(
        onDirectToCashier: () {
          directCalled = true;
        },
      ));
      await tester.pumpAndSettle();

      final cashierButton = find.byKey(const Key('guard_direct_cashier_button'));
      expect(cashierButton, findsOneWidget);
      expect(find.text('Direct Customer to Cashier Counter'), findsOneWidget);

      await tester.ensureVisible(cashierButton);
      await tester.pumpAndSettle();
      await tester.tap(cashierButton);
      await tester.pumpAndSettle();

      expect(directCalled, isTrue);
    });

    testWidgets('Tapping back button triggers onClose callback',
        (tester) async {
      bool closeCalled = false;

      await tester.pumpWidget(createWidgetUnderTest(
        onClose: () {
          closeCalled = true;
        },
      ));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_unpaid_back_button')), findsOneWidget);
      await tester.tap(find.byKey(const Key('guard_unpaid_back_button')));
      await tester.pumpAndSettle();

      expect(closeCalled, isTrue);
    });
  });
}
