import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/cashier/data/repositories/cashier_repository.dart';
import 'package:scango/features/cashier/presentation/screens/cashier_success_screen.dart';
import 'package:scango/features/cashier/presentation/screens/cashier_verification_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';

class MockCashierRepository implements CashierRepository {
  bool shouldFail = false;
  String failureCode = 'INVALID_OTP_CODE';
  String? lastVerifiedSessionId;
  String? lastVerifiedOtp;
  double? lastVerifiedCash;

  @override
  Future<SessionModel> lookupSession(String query) async {
    return SessionModel(
      sessionId: 'SE-233689-AU',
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
      createdAt: DateTime(2026, 11, 24, 13, 15),
      endTime: DateTime(2026, 11, 24, 13, 30),
    );
  }

  @override
  Future<Map<String, dynamic>> verifyCashPayment({
    required String sessionId,
    required String otpCode,
    double? cashReceived,
  }) async {
    lastVerifiedSessionId = sessionId;
    lastVerifiedOtp = otpCode;
    lastVerifiedCash = cashReceived;

    if (shouldFail || otpCode == '0000') {
      throw Exception('[$failureCode] Invalid Cash OTP code. Remaining attempts: 2');
    }

    return {
      'session_id': sessionId,
      'status': 'PAID',
      'amount_settled': 2530.00,
      'cash_received': cashReceived ?? 2530.00,
      'change_returned': (cashReceived != null && cashReceived > 2530.00)
          ? cashReceived - 2530.00
          : 0.0,
      'paid_at': DateTime.now().toIso8601String(),
    };
  }
}

void main() {
  late MockCashierRepository mockRepo;
  late SessionModel testSession;

  setUp(() {
    mockRepo = MockCashierRepository();
    testSession = SessionModel(
      sessionId: 'SE-233689-AU',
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
        SessionItemModel(
          barcode: '8964001001017',
          name: 'Dalda Cooking Oil 1 Litre Pouch',
          unitPrice: 540.0,
          quantity: 2,
          totalPrice: 1080.0,
        ),
      ],
      createdAt: DateTime(2026, 11, 24, 13, 15),
      endTime: DateTime(2026, 11, 24, 13, 30),
    );
  });

  Widget createVerificationWidget({
    void Function(Map<String, dynamic>)? onPaymentConfirmed,
  }) {
    return MaterialApp(
      home: CashierVerificationScreen(
        session: testSession,
        repository: mockRepo,
        counterId: 'Counter #01',
        onPaymentConfirmed: onPaymentConfirmed,
      ),
    );
  }

  Widget createSuccessWidget({
    bool autoReset = false,
    VoidCallback? onReset,
  }) {
    return MaterialApp(
      home: CashierSuccessScreen(
        sessionId: 'SE-233689-AU',
        amountSettled: 2530.00,
        cashReceived: 3000.00,
        changeReturned: 470.00,
        counterId: 'Counter #01',
        autoReset: autoReset,
        autoResetSeconds: 2,
        onReset: onReset,
      ),
    );
  }

  group('SG-039: Cashier Verification Screen (CASH-02: Related Credentials.png)', () {
    testWidgets('Renders all CASH-02 credentials: Session ID, Amount, End Time',
        (tester) async {
      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      expect(find.text('Related Credentials'), findsOneWidget);
      expect(find.text('233689-SE'), findsOneWidget);
      expect(find.text('Rs. 2530'), findsOneWidget);
      expect(find.text('1:30 PM'), findsOneWidget);
      expect(find.text('Customer: Muhammad Salman'), findsOneWidget);
      expect(find.text('UNPAID'), findsOneWidget);
    });

    testWidgets('Renders OTP input, cash tender field, and initial change due',
        (tester) async {
      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_otp_input')), findsOneWidget);
      expect(find.byKey(const Key('cashier_tendered_input')), findsOneWidget);
      expect(find.byKey(const Key('cashier_change_due')), findsOneWidget);
      expect(find.text('PKR 0.00'), findsOneWidget);
    });

    testWidgets('Entering higher cash tendered recalculates change due',
        (tester) async {
      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      // Enter 3000 PKR tendered
      await tester.enterText(
        find.byKey(const Key('cashier_tendered_input')),
        '3000',
      );
      await tester.pumpAndSettle();

      // Change due: 3000 - 2530 = 470.00
      expect(find.text('PKR 470.00'), findsOneWidget);
    });

    testWidgets('Validates empty OTP on Paid tap', (tester) async {
      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byKey(const Key('cashier_paid_button')));
      await tester.tap(find.byKey(const Key('cashier_paid_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_verification_error')), findsOneWidget);
      expect(find.text('Please enter customer 4-digit Cash OTP'), findsOneWidget);
    });

    testWidgets('Validates short OTP (< 4 digits)', (tester) async {
      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('cashier_otp_input')),
        '12',
      );
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byKey(const Key('cashier_paid_button')));
      await tester.tap(find.byKey(const Key('cashier_paid_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_verification_error')), findsOneWidget);
      expect(find.text('Cash OTP must be exactly 4 digits'), findsOneWidget);
    });

    testWidgets('Validates cash shortage when tendered < payable',
        (tester) async {
      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('cashier_otp_input')),
        '4812',
      );
      await tester.enterText(
        find.byKey(const Key('cashier_tendered_input')),
        '2000',
      );
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byKey(const Key('cashier_paid_button')));
      await tester.tap(find.byKey(const Key('cashier_paid_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_verification_error')), findsOneWidget);
      expect(
        find.text(
          'Cash received (PKR 2000.0) is less than total payable (PKR 2530.0)',
        ),
        findsOneWidget,
      );
    });

    testWidgets('Expanding basket shows itemized lines', (tester) async {
      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      expect(find.text('Tapal Danedar Tea 400g x2'), findsNothing);

      final basketTile = find.text('Itemized Basket (4 items)');
      await tester.ensureVisible(basketTile);
      await tester.tap(basketTile);
      await tester.pumpAndSettle();

      expect(find.text('Tapal Danedar Tea 400g x2'), findsOneWidget);
      expect(find.text('Dalda Cooking Oil 1 Litre Pouch x2'), findsOneWidget);
    });

    testWidgets('Submitting valid OTP and tender transitions to Success Screen',
        (tester) async {
      Map<String, dynamic>? paymentResult;

      await tester.pumpWidget(createVerificationWidget(
        onPaymentConfirmed: (res) {
          paymentResult = res;
        },
      ));
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('cashier_otp_input')),
        '4812',
      );
      await tester.enterText(
        find.byKey(const Key('cashier_tendered_input')),
        '3000',
      );
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byKey(const Key('cashier_paid_button')));
      await tester.tap(find.byKey(const Key('cashier_paid_button')));
      await tester.pumpAndSettle();

      // Verify repository was called with correct values
      expect(mockRepo.lastVerifiedSessionId, 'SE-233689-AU');
      expect(mockRepo.lastVerifiedOtp, '4812');
      expect(mockRepo.lastVerifiedCash, 3000.0);
      expect(paymentResult, isNotNull);
      expect(paymentResult!['status'], 'PAID');

      // Verify navigation to Success Screen (CASH-03)
      expect(find.text('PAYMENT SUCCESSFUL'), findsOneWidget);
      expect(
        find.text('Payment Successful - Details Saved in a System'),
        findsOneWidget,
      );
    });

    testWidgets('Displays error banner when backend rejects OTP',
        (tester) async {
      mockRepo.shouldFail = true;

      await tester.pumpWidget(createVerificationWidget());
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const Key('cashier_otp_input')),
        '9999',
      );
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byKey(const Key('cashier_paid_button')));
      await tester.tap(find.byKey(const Key('cashier_paid_button')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('cashier_verification_error')), findsOneWidget);
      expect(
        find.text(
          '[INVALID_OTP_CODE] Invalid Cash OTP code. Remaining attempts: 2',
        ),
        findsOneWidget,
      );
    });
  });

  group('SG-039: Cashier Final Status Screen (CASH-03: Final Status.png)', () {
    testWidgets('Renders success graphic, settlement details, and next CTA',
        (tester) async {
      await tester.pumpWidget(createSuccessWidget());
      await tester.pumpAndSettle();

      expect(find.text('PAYMENT SUCCESSFUL'), findsOneWidget);
      expect(
        find.text('Payment Successful - Details Saved in a System'),
        findsOneWidget,
      );
      expect(find.byKey(const Key('cashier_settlement_card')), findsOneWidget);
      expect(find.text('233689-SE'), findsOneWidget);
      expect(find.text('PKR 2530.00'), findsOneWidget);
      expect(find.text('PKR 3000.00'), findsOneWidget);
      expect(find.text('PKR 470.00'), findsOneWidget);
      expect(find.byKey(const Key('next_customer_button')), findsOneWidget);
    });

    testWidgets('Tapping Next Customer invokes reset callback',
        (tester) async {
      bool resetInvoked = false;

      await tester.pumpWidget(createSuccessWidget(
        onReset: () {
          resetInvoked = true;
        },
      ));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('next_customer_button')));
      await tester.pumpAndSettle();

      expect(resetInvoked, isTrue);
    });

    testWidgets('Auto-reset timer counts down and resets', (tester) async {
      bool autoResetTriggered = false;

      await tester.pumpWidget(createSuccessWidget(
        autoReset: true,
        onReset: () {
          autoResetTriggered = true;
        },
      ));
      await tester.pump();

      // Fast forward timer 3 seconds
      await tester.pump(const Duration(seconds: 3));
      await tester.pumpAndSettle();

      expect(autoResetTriggered, isTrue);
    });
  });
}
