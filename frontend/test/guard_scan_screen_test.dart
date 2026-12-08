import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/guard/data/models/guard_feed_session.dart';
import 'package:scango/features/guard/data/models/guard_kpi_model.dart';
import 'package:scango/features/guard/data/repositories/guard_repository.dart';
import 'package:scango/features/guard/presentation/screens/guard_scan_screen.dart';

class MockGuardRepository implements GuardRepository {
  bool shouldThrow = false;
  String? lastVerifiedPayload;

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
  Future<Map<String, dynamic>> verifyReceipt(String rawQrPayload) async {
    lastVerifiedPayload = rawQrPayload;

    if (shouldThrow) {
      throw Exception('Network verification failed');
    }

    if (rawQrPayload.contains('UNPAID') || rawQrPayload.contains('ALERT')) {
      return {
        'isValid': false,
        'status': 'UNPAID',
        'reason': 'SECURITY_ALERT_UNPAID',
        'session_id': 'SE-UNPAID-999',
        'customer_name': 'Suspicious Customer',
        'total_amount': 3890.00,
      };
    }

    return {
      'isValid': true,
      'status': 'PAID',
      'session_id': 'SE-233689-AU',
      'receipt_no': '233689-SE',
      'customer_name': 'Muhammad Salman',
      'total_amount': 2530.00,
      'payment_method': 'JAZZCASH',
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
    void Function(Map<String, dynamic>)? onVerified,
    void Function(Map<String, dynamic>)? onSecurityAlert,
  }) {
    return MaterialApp(
      home: GuardScanScreen(
        repository: mockRepo,
        enableSimulation: true,
        animateLaser: false,
        gateId: 'Exit Gate #01',
        onVerified: onVerified,
        onSecurityAlert: onSecurityAlert,
      ),
    );
  }

  group('SG-041: Gate Guard QR Scanner Screen (GUARD-02: Scan.png) Tests', () {
    testWidgets('Renders top bar controls, reticle, and instructions',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_simulated_camera_viewfinder')), findsOneWidget);
      expect(find.text('Exit Turnstile Scanner'), findsOneWidget);
      expect(find.text('Exit Gate #01'), findsOneWidget);
      expect(find.byKey(const Key('guard_scan_close_button')), findsOneWidget);
      expect(find.byKey(const Key('guard_torch_toggle')), findsOneWidget);
      expect(find.byKey(const Key('guard_camera_switch')), findsOneWidget);
      expect(
        find.text('Align customer QR exit receipt inside the frame'),
        findsOneWidget,
      );
    });

    testWidgets('Renders manual fallback input card and verify button',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('Manual Receipt / Session ID Fallback'), findsOneWidget);
      expect(find.byKey(const Key('guard_manual_qr_input')), findsOneWidget);
      expect(find.byKey(const Key('guard_manual_verify_button')), findsOneWidget);
      expect(find.text('Verify Exit Receipt'), findsOneWidget);
    });

    testWidgets('Tapping torch toggle updates icon', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.byIcon(Icons.flash_off), findsOneWidget);

      await tester.tap(find.byKey(const Key('guard_torch_toggle')));
      await tester.pumpAndSettle();

      expect(find.byIcon(Icons.flash_on), findsOneWidget);
    });

    testWidgets('Validates empty manual entry submission with error alert',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('guard_manual_verify_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_scan_error_alert')), findsOneWidget);
      expect(
        find.text('Please enter or scan a valid QR receipt payload'),
        findsOneWidget,
      );
    });

    testWidgets('Submitting valid PAID receipt invokes onVerified callback',
        (tester) async {
      Map<String, dynamic>? verifiedResult;

      await tester.pumpWidget(createWidgetUnderTest(
        onVerified: (res) {
          verifiedResult = res;
        },
      ));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('guard_manual_qr_input')),
        'VALID_HEADER.eyJzZXNzaW9uSWQiOiJTRS0yMzM2ODktQVUifQ.VALID_SIG',
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('guard_manual_verify_button')));
      await tester.pumpAndSettle();

      expect(mockRepo.lastVerifiedPayload, isNotNull);
      expect(verifiedResult, isNotNull);
      expect(verifiedResult!['isValid'], isTrue);
      expect(verifiedResult!['status'], 'PAID');
      expect(verifiedResult!['receipt_no'], '233689-SE');
    });

    testWidgets('Submitting UNPAID receipt invokes onSecurityAlert callback',
        (tester) async {
      Map<String, dynamic>? alertResult;

      await tester.pumpWidget(createWidgetUnderTest(
        onSecurityAlert: (res) {
          alertResult = res;
        },
      ));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('guard_manual_qr_input')),
        'UNPAID_PAYLOAD_TOKEN',
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('guard_manual_verify_button')));
      await tester.pumpAndSettle();

      expect(alertResult, isNotNull);
      expect(alertResult!['isValid'], isFalse);
      expect(alertResult!['status'], 'UNPAID');
      expect(alertResult!['reason'], 'SECURITY_ALERT_UNPAID');
    });

    testWidgets('Displays error banner when verification throws',
        (tester) async {
      mockRepo.shouldThrow = true;

      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('guard_manual_qr_input')),
        'SOME_PAYLOAD',
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('guard_manual_verify_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('guard_scan_error_alert')), findsOneWidget);
      expect(find.text('Network verification failed'), findsOneWidget);
    });

    testWidgets('Clear button clears manual entry input field',
        (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('guard_manual_qr_input')),
        '233689-SE',
      );
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('clear_manual_qr_input')), findsOneWidget);

      await tester.tap(find.byKey(const Key('clear_manual_qr_input')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('clear_manual_qr_input')), findsNothing);
    });
  });
}
