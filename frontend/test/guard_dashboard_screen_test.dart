import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/guard/data/models/guard_feed_session.dart';
import 'package:scango/features/guard/data/models/guard_kpi_model.dart';
import 'package:scango/features/guard/data/repositories/guard_repository.dart';
import 'package:scango/features/guard/presentation/screens/guard_dashboard_screen.dart';

class MockGuardRepository implements GuardRepository {
  GuardKpiModel kpis = const GuardKpiModel(
    activeSessions: 28,
    completedToday: 45,
    unpaidAlerts: 0,
    averageExitTimeSeconds: 40,
  );

  final StreamController<List<GuardFeedSession>> feedController =
      StreamController<List<GuardFeedSession>>.broadcast();

  List<GuardFeedSession> sessions = [
    GuardFeedSession(
      sessionId: 'SE-233689-AU',
      customerName: 'Muhammad Salman',
      status: 'PAID',
      paymentMethod: 'JAZZCASH',
      itemCount: 3,
      totalAmount: 2530.00,
      timestamp: DateTime(2026, 11, 24, 13, 30),
    ),
    GuardFeedSession(
      sessionId: 'SE-104928-AU',
      customerName: 'Ayesha Malik',
      status: 'PAID',
      paymentMethod: 'EASYPAISA',
      itemCount: 2,
      totalAmount: 1420.00,
      timestamp: DateTime(2026, 11, 24, 13, 25),
    ),
    GuardFeedSession(
      sessionId: 'SE-559124-AU',
      customerName: 'Usman Tariq',
      status: 'PENDING_PAYMENT',
      paymentMethod: 'CASH',
      itemCount: 4,
      totalAmount: 3890.00,
      timestamp: DateTime(2026, 11, 24, 13, 20),
    ),
  ];

  void pushLiveSessions(List<GuardFeedSession> live) {
    sessions = live;
    feedController.add(live);
  }

  @override
  Future<GuardKpiModel> getKpis() async => kpis;

  @override
  Future<List<GuardFeedSession>> getRecentSessions({
    String? statusFilter,
    String? searchQuery,
  }) async {
    var result = List<GuardFeedSession>.from(sessions);
    if (statusFilter == 'PAID') {
      result = result.where((s) => s.status == 'PAID').toList();
    } else if (statusFilter == 'PENDING') {
      result = result.where((s) => s.status == 'PENDING_PAYMENT').toList();
    }

    if (searchQuery != null && searchQuery.trim().isNotEmpty) {
      final q = searchQuery.trim().toLowerCase();
      result = result.where((s) {
        return s.sessionId.toLowerCase().contains(q) ||
            s.displayId.toLowerCase().contains(q) ||
            s.customerName.toLowerCase().contains(q);
      }).toList();
    }

    return result;
  }

  @override
  Stream<List<GuardFeedSession>> streamFeed() async* {
    yield List<GuardFeedSession>.from(sessions);
    yield* feedController.stream;
  }

  @override
  Future<Map<String, dynamic>> verifyReceipt(String rawQrPayload) async {
    return {
      'isValid': true,
      'status': 'PAID',
      'session_id': 'SE-233689-AU',
      'receipt_no': '233689-SE',
      'customer_name': 'Muhammad Salman',
      'total_amount': 2530.00,
    };
  }

  @override
  Future<Map<String, dynamic>> clearExit(String sessionId) async {
    return {
      'session_id': sessionId,
      'status': 'EXIT_CLEARED',
    };
  }
}

void main() {
  late MockGuardRepository mockRepo;

  setUp(() {
    mockRepo = MockGuardRepository();
  });

  Widget createWidgetUnderTest({
    String userRole = 'GATE_GUARD',
    VoidCallback? onScanPressed,
    void Function(GuardFeedSession)? onSessionTap,
  }) {
    return MaterialApp(
      home: GuardDashboardScreen(
        repository: mockRepo,
        userRole: userRole,
        gateId: 'Exit Gate #01',
        onScanPressed: onScanPressed,
        onSessionTap: onSessionTap,
      ),
    );
  }

  group('SG-040: Gate Guard Live Dashboard (GUARD-01: Home.png) Tests', () {
    testWidgets('Renders top bar with branding, gate identifier, and on duty badge',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('Happy Mart - Exit Guard'), findsOneWidget);
      expect(find.text('Exit Gate #01'), findsOneWidget);
      expect(find.text('On Duty'), findsOneWidget);
      expect(find.byKey(const Key('guard_search_input')), findsOneWidget);
      expect(find.byKey(const Key('guard_scan_qr_button')), findsOneWidget);
    });

    testWidgets('Renders all 4 KPI summary cards with correct metrics',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_kpi_section')), findsOneWidget);
      expect(find.text('Active Session'), findsOneWidget);
      expect(find.text('28'), findsOneWidget);

      expect(find.text('Completed Today'), findsOneWidget);
      expect(find.text('45'), findsOneWidget);

      expect(find.text('Unpaid Alerts'), findsOneWidget);
      expect(find.text('0'), findsOneWidget);

      expect(find.text('Average Exit Time'), findsOneWidget);
      expect(find.text('40s'), findsOneWidget);
    });

    testWidgets('Renders live feed header and Streaming indicator badge',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('Recent Session - Auto Updating'), findsOneWidget);
      expect(find.byKey(const Key('guard_streaming_badge')), findsOneWidget);
      expect(find.text('Streaming'), findsOneWidget);
    });

    testWidgets('Renders filter tabs and initial sessions list',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('filter_all')), findsOneWidget);
      expect(find.byKey(const Key('filter_paid')), findsOneWidget);
      expect(find.byKey(const Key('filter_pending')), findsOneWidget);

      expect(find.text('233689-SE'), findsOneWidget);
      expect(find.text('104928-SE'), findsOneWidget);
      expect(find.text('559124-SE'), findsOneWidget);
      expect(find.text('Muhammad Salman'), findsOneWidget);
    });

    testWidgets('Tapping Paid filter shows only PAID sessions',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('filter_paid')));
      await tester.pumpAndSettle();

      expect(find.text('233689-SE'), findsOneWidget);
      expect(find.text('104928-SE'), findsOneWidget);
      expect(find.text('559124-SE'), findsNothing); // PENDING session hidden
    });

    testWidgets('Tapping Pending filter shows only PENDING sessions',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('filter_pending')));
      await tester.pumpAndSettle();

      expect(find.text('559124-SE'), findsOneWidget);
      expect(find.text('233689-SE'), findsNothing); // PAID session hidden
      expect(find.text('104928-SE'), findsNothing);
    });

    testWidgets('Searching by session ID filters the session list',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('guard_search_input')),
        '233689',
      );
      await tester.pumpAndSettle();

      expect(find.text('233689-SE'), findsOneWidget);
      expect(find.text('104928-SE'), findsNothing);
      expect(find.text('559124-SE'), findsNothing);

      // Clear search
      await tester.tap(find.byKey(const Key('clear_guard_search')));
      await tester.pumpAndSettle();

      expect(find.text('233689-SE'), findsOneWidget);
      expect(find.text('104928-SE'), findsOneWidget);
      expect(find.text('559124-SE'), findsOneWidget);
    });

    testWidgets('Displays empty state when search finds no matches',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('guard_search_input')),
        'UNKNOWN_SESSION_999',
      );
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_empty_feed')), findsOneWidget);
      expect(find.text('No Sessions Found'), findsOneWidget);
    });

    testWidgets('Tapping session card triggers onSessionTap callback',
        (tester) async {
      GuardFeedSession? tappedSession;

      await tester.pumpWidget(createWidgetUnderTest(
        onSessionTap: (session) {
          tappedSession = session;
        },
      ));
      await tester.pumpAndSettle();

      final cardFinder = find.byKey(const Key('guard_session_card_233689-SE'));
      await tester.ensureVisible(cardFinder);
      await tester.pumpAndSettle();

      await tester.tap(cardFinder);
      await tester.pumpAndSettle();

      expect(tappedSession, isNotNull);
      expect(tappedSession!.displayId, '233689-SE');
      expect(tappedSession!.customerName, 'Muhammad Salman');
    });

    testWidgets('Tapping Scan QR triggers onScanPressed callback',
        (tester) async {
      bool scanTriggered = false;

      await tester.pumpWidget(createWidgetUnderTest(
        onScanPressed: () {
          scanTriggered = true;
        },
      ));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('guard_scan_qr_button')));
      await tester.pumpAndSettle();

      expect(scanTriggered, isTrue);
    });

    testWidgets('Enforces RBAC: Access Denied for unauthorized role',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest(userRole: 'CUSTOMER'));
      await tester.pumpAndSettle();

      expect(find.text('Access Denied'), findsOneWidget);
      expect(find.text('Gate Guard Terminal Locked'), findsOneWidget);
      expect(find.byKey(const Key('guard_search_input')), findsNothing);
    });

    testWidgets('Locks the guard dashboard for STORE_MANAGER (FR08-01)',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest(userRole: 'STORE_MANAGER'));
      await tester.pumpAndSettle();

      expect(find.text('Gate Guard Terminal Locked'), findsOneWidget);
      expect(find.byKey(const Key('guard_search_input')), findsNothing);
    });

    testWidgets('SG-048: Real-Time Stream automatically pushes new sessions to feed without user action',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      // Initially renders 3 sessions
      expect(find.text('Muhammad Salman'), findsOneWidget);
      expect(find.text('Ayesha Malik'), findsOneWidget);
      expect(find.text('Hamza Khan'), findsNothing);

      // Simulate real-time arrival of new shopper through stream
      final newLiveList = [
        GuardFeedSession(
          sessionId: 'SE-999888-AU',
          customerName: 'Hamza Khan',
          status: 'PAID',
          paymentMethod: 'EASYPAISA',
          itemCount: 5,
          totalAmount: 4200.00,
          timestamp: DateTime.now(),
        ),
        ...mockRepo.sessions,
      ];

      mockRepo.pushLiveSessions(newLiveList);
      await tester.pumpAndSettle();

      // Verify the new session immediately appears in UI
      expect(find.text('Hamza Khan'), findsOneWidget);
      expect(find.text('999888-SE'), findsOneWidget);
      expect(find.text('PKR 4200.00'), findsOneWidget);
    });

    testWidgets('SG-048: Real-time stream respects active tab filter',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      // Tap [Paid] filter tab
      await tester.tap(find.text('Paid'));
      await tester.pumpAndSettle();

      // Push mixed list
      final mixedList = [
        GuardFeedSession(
          sessionId: 'SE-111222-AU',
          customerName: 'Zainab Bibi',
          status: 'PAID',
          paymentMethod: 'CASH',
          totalAmount: 1800.00,
          timestamp: DateTime.now(),
        ),
        GuardFeedSession(
          sessionId: 'SE-333444-AU',
          customerName: 'Bilal Hassan',
          status: 'PENDING_PAYMENT',
          paymentMethod: 'CASH',
          totalAmount: 950.00,
          timestamp: DateTime.now(),
        ),
      ];

      mockRepo.pushLiveSessions(mixedList);
      await tester.pumpAndSettle();

      // Only PAID session is visible under Paid tab
      expect(find.text('Zainab Bibi'), findsOneWidget);
      expect(find.text('Bilal Hassan'), findsNothing);
    });

    testWidgets('SG-048: DefaultGuardRepository streamFeed & live manipulation contract',
        (tester) async {
      final defaultRepo = DefaultGuardRepository();
      final stream = defaultRepo.streamFeed();

      final firstEvent = await stream.first;
      expect(firstEvent.isNotEmpty, isTrue);

      final newSession = GuardFeedSession(
        sessionId: 'SE-777666-AU',
        customerName: 'Kashif Ali',
        status: 'PAID',
        totalAmount: 1200.0,
        timestamp: DateTime.now(),
      );

      defaultRepo.addLiveSession(newSession);
      final updated = await defaultRepo.getRecentSessions();
      expect(updated.first.sessionId, 'SE-777666-AU');
      expect(updated.first.customerName, 'Kashif Ali');

      // Update status
      defaultRepo.updateSessionStatus('SE-777666-AU', 'EXIT_CLEARED');
      final cleared = await defaultRepo.getRecentSessions();
      expect(cleared.first.status, 'EXIT_CLEARED');
    });
  });
}
