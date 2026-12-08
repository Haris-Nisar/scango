import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/guard/data/models/guard_feed_session.dart';
import 'package:scango/features/guard/data/models/guard_kpi_model.dart';
import 'package:scango/features/guard/data/repositories/guard_repository.dart';
import 'package:scango/features/guard/presentation/screens/guard_bill_slip_screen.dart';

class MockGuardRepository implements GuardRepository {
  bool shouldThrow = false;
  String? lastClearedSessionId;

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
  Future<Map<String, dynamic>> clearExit(String sessionId) async {
    lastClearedSessionId = sessionId;
    if (shouldThrow) {
      throw Exception('Network turnstile timeout error');
    }
    return {
      'session_id': sessionId,
      'status': 'EXIT_CLEARED',
      'cleared_at': DateTime.now().toIso8601String(),
    };
  }
}

void main() {
  late MockGuardRepository mockRepo;

  setUp(() {
    mockRepo = MockGuardRepository();
  });

  final sampleVerificationData = {
    'session_id': 'SE-233689-AU',
    'receipt_no': '233689-SE',
    'customer_name': 'Muhammad Salman',
    'total_amount': 5450.00,
    'payment_method': 'Wallet',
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
    void Function(Map<String, dynamic>)? onApproved,
    VoidCallback? onClose,
  }) {
    return MaterialApp(
      home: GuardBillSlipScreen(
        verificationData: data ?? sampleVerificationData,
        repository: mockRepo,
        onPrint: onPrint,
        onApproved: onApproved,
        onClose: onClose,
      ),
    );
  }

  group('SG-042: Gate Guard Verified PAID Exit Slip (GUARD-03: Bill Slip.png) Tests', () {
    testWidgets('Renders top bar with Session ID, Details pill, and Happy Mart brand',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_top_session_id')), findsOneWidget);
      expect(find.text('233689-SE'), findsWidgets);
      expect(find.text('Session ID'), findsOneWidget);
      expect(find.text('Details'), findsOneWidget);
      expect(find.text('HAPPY MART'), findsWidgets);
    });

    testWidgets('Renders thermal receipt card with header, products, and total amount',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_thermal_receipt_no')), findsOneWidget);
      expect(find.text('Receipt No: 233689-SE'), findsOneWidget);
      expect(find.text('Face Wash - Ponds'), findsOneWidget);
      expect(find.text('Shampoo - Dove'), findsOneWidget);
      expect(find.text('Oil - Dalda'), findsOneWidget);
      expect(find.byKey(const Key('guard_thermal_total_amount')), findsOneWidget);
      expect(find.text('Rs.5450'), findsWidgets);
      expect(find.text('Thank You For Shopping!'), findsOneWidget);
      expect(find.text('Visit Again'), findsOneWidget);
    });

    testWidgets('Renders Status, Amount, and Time detail cards with navy borders',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('Status:'), findsOneWidget);
      expect(find.byKey(const Key('guard_slip_status_field')), findsOneWidget);
      expect(find.text('Paid via Wallet'), findsOneWidget);

      expect(find.text('Amount:'), findsOneWidget);
      expect(find.byKey(const Key('guard_slip_amount_field')), findsOneWidget);

      expect(find.text('Time:'), findsOneWidget);
      expect(find.byKey(const Key('guard_slip_time_field')), findsOneWidget);
      expect(find.text('01:30 PM'), findsOneWidget);
    });

    testWidgets('Tapping printer action button invokes onPrint callback',
        (tester) async {
      bool printCalled = false;
      await tester.pumpWidget(createWidgetUnderTest(
        onPrint: () {
          printCalled = true;
        },
      ));
      await tester.pumpAndSettle();

      final printButton = find.byKey(const Key('guard_print_bill_button'));
      expect(printButton, findsOneWidget);
      await tester.ensureVisible(printButton);
      await tester.pumpAndSettle();
      await tester.tap(printButton);
      await tester.pumpAndSettle();

      expect(printCalled, isTrue);
    });

    testWidgets('Tapping Approve Exit clears exit turnstile and updates button',
        (tester) async {
      Map<String, dynamic>? approvedResult;

      await tester.pumpWidget(createWidgetUnderTest(
        onApproved: (res) {
          approvedResult = res;
        },
      ));
      await tester.pumpAndSettle();

      final approveButton = find.byKey(const Key('guard_approve_exit_button'));
      expect(approveButton, findsOneWidget);
      expect(find.text('Approve Exit'), findsOneWidget);

      await tester.ensureVisible(approveButton);
      await tester.pumpAndSettle();
      await tester.tap(approveButton);
      await tester.pumpAndSettle();

      expect(mockRepo.lastClearedSessionId, 'SE-233689-AU');
      expect(approvedResult, isNotNull);
      expect(approvedResult!['status'], 'EXIT_CLEARED');
      expect(find.text('Exit Cleared ✓'), findsOneWidget);
    });

    testWidgets('Displays error banner when exit clearance throws exception',
        (tester) async {
      mockRepo.shouldThrow = true;

      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final approveButton = find.byKey(const Key('guard_approve_exit_button'));
      await tester.ensureVisible(approveButton);
      await tester.pumpAndSettle();
      await tester.tap(approveButton);
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_bill_error_banner')), findsOneWidget);
      expect(find.text('Network turnstile timeout error'), findsOneWidget);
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

      expect(find.byKey(const Key('guard_slip_back_button')), findsOneWidget);
      await tester.tap(find.byKey(const Key('guard_slip_back_button')));
      await tester.pumpAndSettle();

      expect(closeCalled, isTrue);
    });
  });
}
