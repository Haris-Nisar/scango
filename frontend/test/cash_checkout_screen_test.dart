import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/payment/data/models/cash_otp_model.dart';
import 'package:scango/features/payment/data/models/payment_method_option.dart';
import 'package:scango/features/payment/data/repositories/payment_repository.dart';
import 'package:scango/features/payment/presentation/screens/cash_checkout_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/presentation/screens/pre_payment_receipt_screen.dart';

/// Fake Payment Repository for deterministic testing
class MockPaymentRepository implements PaymentRepository {
  CashOtpModel? mockOtp;
  int requestCount = 0;

  MockPaymentRepository({this.mockOtp});

  @override
  Future<CashOtpModel> requestCashOtp(String sessionId, {double? totalPayable}) async {
    requestCount++;
    return mockOtp ??
        CashOtpModel(
          sessionId: sessionId,
          otpCode: '8492',
          expiresAt: DateTime.now().add(const Duration(minutes: 10)),
          expiresInSeconds: 600,
          totalPayable: 2750.0,
          instructions: 'Present code 8492 to any cashier counter.',
        );
  }

  @override
  Future<Map<String, dynamic>> initiateOnlinePayment({
    required String sessionId,
    required PaymentChannel channel,
    required String mobileNumber,
    String? cnicLast4,
  }) async {
    return {'status': 'INITIATED'};
  }

  @override
  Future<Map<String, dynamic>> getPaymentStatus(String transactionId) async {
    return {'status': 'COMPLETED'};
  }
}

void main() {
  final testSession = SessionModel(
    sessionId: 'SE-233689-AU',
    customerUid: 'cust_ali_101',
    customerName: 'Muhammad Salman',
    status: 'PENDING_PAYMENT',
    createdAt: DateTime.now().subtract(const Duration(minutes: 15)),
    totalAmount: 2530.0,
    subtotal: 2144.07,
    taxAmount: 385.93,
    isLocked: true,
    items: const [
      SessionItemModel(
        barcode: '8964000101114',
        name: 'Shan Biryani Masala 50g',
        unitPrice: 130.0,
        quantity: 2,
        totalPrice: 260.0,
      ),
      SessionItemModel(
        barcode: '8964001001017',
        name: 'Dalda Cooking Oil 1 Litre Pouch',
        unitPrice: 540.0,
        quantity: 4,
        totalPrice: 2160.0,
      ),
    ],
  );

  final testOtp = CashOtpModel(
    sessionId: 'SE-233689-AU',
    otpCode: '4812',
    expiresAt: DateTime.now().add(const Duration(minutes: 10)),
    expiresInSeconds: 600,
    totalPayable: 2530.0,
    instructions: 'Present code 4812 and cash to any fast-track cashier counter.',
  );

  group('CashOtpModel Unit Tests', () {
    test('CashOtpModel fromJson and toJson serialization', () {
      final json = {
        'session_id': 'SE-998877-AU',
        'otp_code': '7721',
        'expires_at': '2026-11-23T22:30:00.000Z',
        'expires_in_seconds': 600,
        'total_payable': 1850.50,
        'instructions': 'Present code 7721 to cashier.',
      };

      final model = CashOtpModel.fromJson(json);
      expect(model.sessionId, 'SE-998877-AU');
      expect(model.otpCode, '7721');
      expect(model.expiresInSeconds, 600);
      expect(model.totalPayable, 1850.50);
      expect(model.instructions, 'Present code 7721 to cashier.');

      final serialized = model.toJson();
      expect(serialized['otp_code'], '7721');
      expect(serialized['total_payable'], 1850.50);
    });

    test('isExpired and remainingSeconds logic', () {
      final unexpired = CashOtpModel(
        sessionId: 'SE-1',
        otpCode: '1111',
        expiresAt: DateTime.now().add(const Duration(minutes: 5)),
        totalPayable: 500,
        instructions: 'Test',
      );
      expect(unexpired.isExpired, isFalse);
      expect(unexpired.remainingSeconds, greaterThan(0));

      final expired = CashOtpModel(
        sessionId: 'SE-2',
        otpCode: '2222',
        expiresAt: DateTime.now().subtract(const Duration(minutes: 1)),
        totalPayable: 500,
        instructions: 'Test',
      );
      expect(expired.isExpired, isTrue);
      expect(expired.remainingSeconds, equals(0));
    });
  });

  group('CashCheckoutScreen Widget Tests (SG-034)', () {
    testWidgets('renders all CUST Cash Checkout UI components, 4-digit code, and instructions',
        (WidgetTester tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: CashCheckoutScreen(
            session: testSession,
            initialOtp: testOtp,
            enableTimer: false,
          ),
        ),
      );

      // Verify Header
      expect(find.text('Cashier Checkout'), findsOneWidget);
      expect(find.text('Happy Mart - Sector F-7'), findsOneWidget);
      expect(find.text('SE-233689-AU'), findsOneWidget);
      expect(find.text('Total Cash Payable:'), findsOneWidget);
      expect(find.text('PKR 2530'), findsOneWidget);

      // Verify Hero 4-Digit Code
      expect(find.text('4-DIGIT CASHIER OTP'), findsOneWidget);
      expect(find.text('Show this code to the cashier to pay'), findsOneWidget);
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_0')), matching: find.text('4')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_1')), matching: find.text('8')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_2')), matching: find.text('1')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_3')), matching: find.text('2')),
        findsOneWidget,
      );

      // Verify Countdown Timer
      expect(find.text('Code Expires In'), findsOneWidget);
      expect(find.byKey(const Key('cash_countdown_timer_text')), findsOneWidget);

      // Verify Step-by-Step Instructions
      expect(find.text('How to Complete Cash Payment'), findsOneWidget);
      expect(find.text('Proceed to any Fast-Track Cashier'), findsOneWidget);
      expect(find.text('Provide Session ID & 4-Digit Code'), findsOneWidget);
      expect(find.text('Hand Physical Cash'), findsOneWidget);
      expect(find.text('Instant Exit QR Receipt'), findsOneWidget);

      // Verify Action Buttons
      expect(find.byKey(const Key('check_status_button')), findsOneWidget);
      expect(find.byKey(const Key('regenerate_otp_button')), findsOneWidget);
      expect(find.byKey(const Key('change_payment_method_button')), findsOneWidget);
    });

    testWidgets('renders expired state when timer reaches 00:00',
        (WidgetTester tester) async {
      final expiredOtp = testOtp.copyWith(
        expiresAt: DateTime.now().subtract(const Duration(seconds: 5)),
        expiresInSeconds: 0,
      );

      await tester.pumpWidget(
        MaterialApp(
          home: CashCheckoutScreen(
            session: testSession,
            initialOtp: expiredOtp,
            enableTimer: false,
          ),
        ),
      );

      expect(find.text('Time Expired'), findsOneWidget);
      expect(find.text('00:00'), findsOneWidget);
      expect(find.text('Code Expired - Tap below to regenerate'), findsOneWidget);
      expect(find.byKey(const Key('regenerate_expired_otp_button')), findsOneWidget);
      expect(find.byKey(const Key('check_status_button')), findsNothing);
    });

    testWidgets('triggers onStatusConfirmed callback on tapping Handed Cash button',
        (WidgetTester tester) async {
      bool statusChecked = false;

      await tester.pumpWidget(
        MaterialApp(
          home: CashCheckoutScreen(
            session: testSession,
            initialOtp: testOtp,
            enableTimer: false,
            onStatusConfirmed: () {
              statusChecked = true;
            },
          ),
        ),
      );

      final checkBtn = find.byKey(const Key('check_status_button'));
      await tester.ensureVisible(checkBtn);
      await tester.tap(checkBtn);
      await tester.pump();

      expect(statusChecked, isTrue);
    });

    testWidgets('triggers onChangePaymentMethod callback on tapping Change Payment Method',
        (WidgetTester tester) async {
      bool changed = false;

      await tester.pumpWidget(
        MaterialApp(
          home: CashCheckoutScreen(
            session: testSession,
            initialOtp: testOtp,
            enableTimer: false,
            onChangePaymentMethod: () {
              changed = true;
            },
          ),
        ),
      );

      final changeBtn = find.byKey(const Key('change_payment_method_button'));
      await tester.ensureVisible(changeBtn);
      await tester.tap(changeBtn);
      await tester.pump();

      expect(changed, isTrue);
    });

    testWidgets('regenerates code upon tapping Regenerate Code button',
        (WidgetTester tester) async {
      final mockRepo = MockPaymentRepository(
        mockOtp: CashOtpModel(
          sessionId: 'SE-233689-AU',
          otpCode: '9183',
          expiresAt: DateTime.now().add(const Duration(minutes: 10)),
          totalPayable: 2530.0,
          instructions: 'Code regenerated',
        ),
      );

      await tester.pumpWidget(
        MaterialApp(
          home: CashCheckoutScreen(
            session: testSession,
            initialOtp: testOtp,
            paymentRepository: mockRepo,
            enableTimer: false,
          ),
        ),
      );

      // Initial code is 4812
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_0')), matching: find.text('4')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_1')), matching: find.text('8')),
        findsOneWidget,
      );

      final regenBtn = find.byKey(const Key('regenerate_otp_button'));
      await tester.ensureVisible(regenBtn);
      await tester.tap(regenBtn);
      await tester.pumpAndSettle();

      // Repository called and code updated to 9183
      expect(mockRepo.requestCount, 1);
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_0')), matching: find.text('9')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_1')), matching: find.text('1')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_2')), matching: find.text('8')),
        findsOneWidget,
      );
      expect(
        find.descendant(of: find.byKey(const Key('otp_digit_3')), matching: find.text('3')),
        findsOneWidget,
      );
    });

    testWidgets('navigates from PrePaymentReceiptScreen to CashCheckoutScreen on Hand Cash tap',
        (WidgetTester tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: PrePaymentReceiptScreen(session: testSession),
        ),
      );

      final handCashBtn = find.byKey(const Key('hand_cash_button'));
      await tester.ensureVisible(handCashBtn);
      await tester.tap(handCashBtn);
      await tester.pumpAndSettle();

      // Dialog opens, tap Proceed to Cash OTP
      expect(find.text('Cash Payment Request'), findsOneWidget);
      final proceedBtn = find.byKey(const Key('proceed_to_cash_otp_button'));
      await tester.tap(proceedBtn);
      await tester.pumpAndSettle();

      // Should have pushed CashCheckoutScreen
      expect(find.byType(CashCheckoutScreen), findsOneWidget);
      expect(find.text('Cashier Checkout'), findsOneWidget);
    });
  });
}
