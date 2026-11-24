import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/receipt/presentation/screens/digital_qr_receipt_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/data/repositories/session_repository.dart';
import 'package:scango/features/session/presentation/screens/payment_processing_waiting_screen.dart';

class MockStreamSessionRepository implements SessionRepository {
  final StreamController<SessionModel> _controller =
      StreamController<SessionModel>.broadcast();
  SessionModel? currentSession;
  int getSessionByIdCalls = 0;

  MockStreamSessionRepository({this.currentSession});

  @override
  Stream<SessionModel> streamSession(String sessionId) async* {
    if (currentSession != null && currentSession!.sessionId == sessionId) {
      yield currentSession!;
    }
    yield* _controller.stream.where((s) => s.sessionId == sessionId);
  }

  void pushUpdate(SessionModel session) {
    currentSession = session;
    _controller.add(session);
  }

  @override
  Future<SessionModel?> getSessionById(String sessionId) async {
    getSessionByIdCalls++;
    return currentSession;
  }

  @override
  Future<SessionModel> startSession({String? storeId}) async => throw UnimplementedError();

  @override
  Future<SessionModel?> getActiveSession() async => currentSession;

  @override
  Future<SessionModel> cancelSession(String sessionId, {String? reason}) async => throw UnimplementedError();

  @override
  Future<SessionModel> addItemToCart(String sessionId, {required String barcode, int quantity = 1, String? notes}) async => throw UnimplementedError();

  @override
  Future<SessionModel> updateItemQuantity(String sessionId, {required String barcode, int? quantity, int? delta, String? notes}) async => throw UnimplementedError();

  @override
  Future<SessionModel> clearCart(String sessionId) async => throw UnimplementedError();

  @override
  Future<SessionModel> validateAndFreezeCart(String sessionId) async => throw UnimplementedError();
}

void main() {
  const testSessionId = 'SE-233689-AU';

  final pendingSession = SessionModel(
    sessionId: testSessionId,
    customerUid: 'cust_salman_101',
    customerName: 'Muhammad Salman',
    status: 'PENDING_PAYMENT',
    subtotal: 2500.0,
    taxAmount: 30.0,
    totalAmount: 2530.0,
    items: const [
      SessionItemModel(
        barcode: '8964000301019',
        name: "Olper's Milk 1L",
        unitPrice: 280.0,
        quantity: 2,
        totalPrice: 560.0,
      ),
    ],
  );

  final paidSession = pendingSession.copyWith(
    status: 'PAID',
    receipt: {
      'receipt_id': 'RCP-233689-ISB',
      'receipt_token': 'test_signed_token_233689',
      'is_redeemed': false,
    },
    payment: {
      'payment_method': 'CASH',
      'status': 'PAID',
      'amount': 2530.0,
    },
  );

  Widget createTestWidget({
    required SessionRepository repository,
    SessionModel? initialSession,
    void Function(SessionModel)? onPaymentCompleted,
    VoidCallback? onBack,
  }) {
    return MaterialApp(
      home: PaymentProcessingWaitingScreen(
        sessionId: testSessionId,
        initialSession: initialSession,
        sessionRepository: repository,
        onPaymentCompleted: onPaymentCompleted,
        onBack: onBack,
      ),
    );
  }

  group('PaymentProcessingWaitingScreen (Screen CUST-17) & Real-Time Sync (SG-047)', () {
    testWidgets('1. Renders initial waiting state with animated progress and pending status', (tester) async {
      final mockRepo = MockStreamSessionRepository(currentSession: pendingSession);

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        initialSession: pendingSession,
      ));
      await tester.pump();

      expect(find.text('Verification Processing'), findsOneWidget);
      expect(find.text('LIVE SYNC'), findsOneWidget);
      expect(find.text('Receipt Generation in Progress'), findsOneWidget);
      expect(find.textContaining('Please wait for Verification Processing'), findsOneWidget);
      expect(find.text('SE-233689-AU'), findsOneWidget);
      expect(find.textContaining('2,530.00'), findsOneWidget);
      expect(find.text('PENDING VERIFICATION'), findsOneWidget);
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      expect(find.byKey(const Key('check_status_now_button')), findsOneWidget);
      expect(find.byKey(const Key('view_digital_receipt_button')), findsNothing);
    });

    testWidgets('2. Automatically transitions to Paid state when Firestore stream pushes PAID status (SG-047)', (tester) async {
      final mockRepo = MockStreamSessionRepository(currentSession: pendingSession);
      SessionModel? completedSession;

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        initialSession: pendingSession,
        onPaymentCompleted: (session) => completedSession = session,
      ));
      await tester.pump();

      // Initially in pending state
      expect(find.text('Receipt Generation in Progress'), findsOneWidget);
      expect(find.text('PENDING VERIFICATION'), findsOneWidget);
      expect(completedSession, isNull);

      // Simulate Cashier or Payment Webhook updating Firestore document to PAID
      mockRepo.pushUpdate(paidSession);
      await tester.pumpAndSettle();

      // UI instantly advances without manual user action
      expect(find.text('Receipt Generated Successfully'), findsOneWidget);
      expect(find.textContaining('Processing Almost Done'), findsOneWidget);
      expect(find.text('PAID'), findsOneWidget);
      expect(find.byIcon(Icons.check_circle_rounded), findsOneWidget);
      expect(find.byKey(const Key('view_digital_receipt_button')), findsOneWidget);
      expect(find.byKey(const Key('check_status_now_button')), findsNothing);

      // Callback triggered with paid session model
      expect(completedSession, isNotNull);
      expect(completedSession!.isPaid, isTrue);
      expect(completedSession!.status, 'PAID');
    });

    testWidgets('3. Manual fallback "Check Status Now" checks session document', (tester) async {
      final mockRepo = MockStreamSessionRepository(currentSession: pendingSession);

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        initialSession: pendingSession,
      ));
      await tester.pump();

      expect(mockRepo.getSessionByIdCalls, 0);

      // Tap manual refresh button
      await tester.tap(find.byKey(const Key('check_status_now_button')));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));

      expect(mockRepo.getSessionByIdCalls, 1);
    });

    testWidgets('4. If session is initially already paid, immediately renders success state', (tester) async {
      final mockRepo = MockStreamSessionRepository(currentSession: paidSession);

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        initialSession: paidSession,
      ));
      await tester.pumpAndSettle();

      expect(find.text('Receipt Generated Successfully'), findsOneWidget);
      expect(find.text('PAID'), findsOneWidget);
      expect(find.byKey(const Key('view_digital_receipt_button')), findsOneWidget);
    });

    testWidgets('5. Tapping View Digital QR Receipt navigates to DigitalQrReceiptScreen', (tester) async {
      final mockRepo = MockStreamSessionRepository(currentSession: paidSession);

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        initialSession: paidSession,
      ));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('view_digital_receipt_button')));
      await tester.pumpAndSettle();

      expect(find.byType(DigitalQrReceiptScreen), findsOneWidget);
    });

    testWidgets('6. Back button triggers onBack or navigation pop', (tester) async {
      bool backTapped = false;
      final mockRepo = MockStreamSessionRepository(currentSession: pendingSession);

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        initialSession: pendingSession,
        onBack: () => backTapped = true,
      ));
      await tester.pump();

      await tester.tap(find.byKey(const Key('processing_back_button')));
      await tester.pump();

      expect(backTapped, isTrue);
    });
  });
}
