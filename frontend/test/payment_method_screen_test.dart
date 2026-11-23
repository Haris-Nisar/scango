import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/payment/data/models/payment_method_option.dart';
import 'package:scango/features/payment/presentation/screens/payment_method_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/presentation/screens/pre_payment_receipt_screen.dart';

void main() {
  final testSession = SessionModel(
    sessionId: 'SE-233689-AU',
    customerUid: 'cust_test_01',
    customerName: 'Muhammad Salman',
    storeId: 'store_isb_f7',
    status: 'PENDING_PAYMENT',
    subtotal: 2500.0,
    taxAmount: 450.0,
    totalAmount: 2950.0,
    currency: 'PKR',
    isLocked: true,
    items: const [
      SessionItemModel(
        barcode: '8964000123456',
        name: 'Keratin Creamy Hair Mask',
        unitPrice: 2000.0,
        quantity: 1,
        totalPrice: 2000.0,
        taxRate: 0.18,
        category: 'Beauty',
      ),
      SessionItemModel(
        barcode: '8964000987654',
        name: 'Olpers Milk 1L',
        unitPrice: 250.0,
        quantity: 2,
        totalPrice: 500.0,
        taxRate: 0.18,
        category: 'Dairy',
      ),
    ],
  );

  Widget createWidgetUnderTest({
    SessionModel? session,
    void Function(PaymentChannel, Map<String, dynamic>)? onPay,
    VoidCallback? onBack,
  }) {
    return MaterialApp(
      home: PaymentMethodScreen(
        session: session ?? testSession,
        onPay: onPay,
        onBack: onBack,
      ),
    );
  }

  group('SG-030: Payment Method Chooser (Payment Method.png CUST-16) Tests', () {
    testWidgets('Renders header, session banner, and all payment channels', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      // Header
      expect(find.text('Select Payment Method'), findsOneWidget);
      expect(find.text('100% Encrypted & Secure Checkout'), findsOneWidget);

      // Session Banner
      expect(find.text('SE-233689-AU'), findsOneWidget);
      expect(find.text('PKR 2950'), findsWidgets);

      // Channels
      expect(find.text('Saved Payment Method'), findsOneWidget);
      expect(find.text('JazzCash Mobile Account'), findsOneWidget);
      expect(find.text('SAVED'), findsOneWidget);

      expect(find.text('Other Payment Channels'), findsOneWidget);
      expect(find.text('Credit or Debit Card'), findsOneWidget);
      expect(find.text('EasyPaisa Mobile Account'), findsOneWidget);
      expect(find.text('HBL / 1Link Direct Pay'), findsOneWidget);
      expect(find.text('Cash at Counter'), findsOneWidget);
    });

    testWidgets('Default selection is Saved JazzCash with mobile number field', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('JazzCash Wallet Direct Debit'), findsOneWidget);
      expect(find.text('0322-1234141'), findsOneWidget);
    });

    testWidgets('Selecting Credit/Debit Card shows card input fields', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final cardOption = find.text('Credit or Debit Card');
      await tester.ensureVisible(cardOption);
      await tester.pumpAndSettle();

      await tester.tap(cardOption);
      await tester.pumpAndSettle();

      expect(find.text('Card Details'), findsOneWidget);
      expect(find.text('Card Number'), findsOneWidget);
      expect(find.text('Expiry'), findsOneWidget);
      expect(find.text('CVV'), findsOneWidget);
      expect(find.text('Cardholder Name'), findsOneWidget);
    });

    testWidgets('Selecting EasyPaisa shows EasyPaisa account field', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final easyPaisaOption = find.text('EasyPaisa Mobile Account');
      await tester.ensureVisible(easyPaisaOption);
      await tester.pumpAndSettle();

      await tester.tap(easyPaisaOption);
      await tester.pumpAndSettle();

      expect(find.text('EasyPaisa Mobile Account Number'), findsOneWidget);
      expect(find.text('0345-9876543'), findsOneWidget);
    });

    testWidgets('Selecting HBL Direct shows bank account input field', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final hblOption = find.text('HBL / 1Link Direct Pay');
      await tester.ensureVisible(hblOption);
      await tester.pumpAndSettle();

      await tester.tap(hblOption);
      await tester.pumpAndSettle();

      expect(find.text('HBL / 1Link Direct Account Debit'), findsOneWidget);
      expect(find.text('1092-79012345-03'), findsOneWidget);
    });

    testWidgets('Selecting Cash at Counter shows Cash OTP counter notice', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final cashOption = find.text('Cash at Counter');
      await tester.ensureVisible(cashOption);
      await tester.pumpAndSettle();

      await tester.tap(cashOption);
      await tester.pumpAndSettle();

      expect(
        find.textContaining('Selecting Cash at Counter generates a 10-minute Cash OTP'),
        findsOneWidget,
      );
    });

    testWidgets('Pricing breakdown card displays accurate 18% FBR GST math and total', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final breakdownTitle = find.text('Payment Breakdown');
      await tester.ensureVisible(breakdownTitle);
      await tester.pumpAndSettle();

      expect(find.text('Cart Subtotal'), findsOneWidget);
      expect(find.text('PKR 2500'), findsOneWidget);

      expect(find.text('FBR Sales Tax (18% GST)'), findsOneWidget);
      expect(find.text('PKR 450'), findsOneWidget);

      expect(find.text('Gateway Processing Fee'), findsOneWidget);
      expect(find.text('FREE (PKR 0)'), findsOneWidget);

      expect(find.text('Total Amount Payable'), findsOneWidget);
      expect(find.byKey(const Key('payment_total_amount')), findsOneWidget);
    });

    testWidgets('Tapping [Activate & Pay] invokes onPay with channel and payload', (tester) async {
      PaymentChannel? receivedChannel;
      Map<String, dynamic>? receivedData;

      await tester.pumpWidget(createWidgetUnderTest(
        onPay: (channel, data) {
          receivedChannel = channel;
          receivedData = data;
        },
      ));
      await tester.pumpAndSettle();

      final payBtn = find.byKey(const Key('activate_and_pay_button'));
      expect(payBtn, findsOneWidget);

      await tester.tap(payBtn);
      await tester.pumpAndSettle();

      expect(receivedChannel, equals(PaymentChannel.savedJazzCash));
      expect(receivedData?['channel'], equals('savedJazzCash'));
      expect(receivedData?['session_id'], equals('SE-233689-AU'));
      expect(receivedData?['amount'], equals(2950.0));
      expect(receivedData?['phone'], equals('0322-1234141'));
    });

    testWidgets('Tapping back button triggers onBack callback', (tester) async {
      bool backClicked = false;
      await tester.pumpWidget(createWidgetUnderTest(
        onBack: () => backClicked = true,
      ));
      await tester.pumpAndSettle();

      final backBtn = find.byKey(const Key('payment_method_back_button'));
      await tester.tap(backBtn);
      await tester.pumpAndSettle();

      expect(backClicked, isTrue);
    });

    testWidgets('PrePaymentReceiptScreen navigates to PaymentMethodScreen on Online Pay', (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: PrePaymentReceiptScreen(session: testSession),
        ),
      );
      await tester.pumpAndSettle();

      final onlinePayBtn = find.byKey(const Key('online_pay_button'));
      await tester.ensureVisible(onlinePayBtn);
      await tester.pumpAndSettle();

      await tester.tap(onlinePayBtn);
      await tester.pumpAndSettle();

      expect(find.byType(PaymentMethodScreen), findsOneWidget);
      expect(find.text('Select Payment Method'), findsOneWidget);
      expect(find.text('Saved Payment Method'), findsOneWidget);
      expect(find.byKey(const Key('activate_and_pay_button')), findsOneWidget);
    });
  });
}
