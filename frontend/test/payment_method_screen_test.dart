import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/payment/data/models/cash_otp_model.dart';
import 'package:scango/features/payment/data/models/payment_method_option.dart';
import 'package:scango/features/payment/data/repositories/payment_repository.dart';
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
    void Function(String)? onPay,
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
    testWidgets('shows saved and other payment methods with frozen subtotal and total', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      expect(find.text('My Saved Payment Method'), findsOneWidget);
      expect(find.text('0322****141'), findsOneWidget);
      expect(find.text('Other Payment Method'), findsOneWidget);
      expect(find.text('Credit/Debit Card'), findsOneWidget);
      expect(find.text('EasyPaisa'), findsOneWidget);
      expect(find.text('HBL Bank Account'), findsOneWidget);
      expect(find.text('Cash on Delivery'), findsOneWidget);
      expect(find.text('Rs.2500'), findsOneWidget);
      expect(find.text('Rs.2950'), findsOneWidget);
      expect(find.text('Activate & Pay'), findsOneWidget);
    });

    testWidgets('JazzCash and EasyPaisa carry a DEMO tag', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      expect(find.text('DEMO'), findsNWidgets(2));
    });

    testWidgets('paying with an online method settles via the gateway and shows success', (tester) async {
      final repo = _FakePaymentRepository();
      await tester.pumpWidget(MaterialApp(home: PaymentMethodScreen(session: testSession, paymentRepository: repo)));
      await tester.tap(find.text('0322****141'));
      await tester.pump();
      final pay = find.byKey(const Key('activate_and_pay_button'));
      await tester.ensureVisible(pay);
      await tester.tap(pay);
      await tester.pump();
      await tester.pump();
      expect(repo.channels, [PaymentChannel.savedJazzCash]);
      expect(find.text('Payment successful'), findsOneWidget);
      expect(find.text('Online payment will be available soon for now.'), findsNothing);
    });

    testWidgets('a declined payment shows the reason and stays on the screen', (tester) async {
      final repo = _FakePaymentRepository(fail: true);
      await tester.pumpWidget(MaterialApp(home: PaymentMethodScreen(session: testSession, paymentRepository: repo)));
      final option = find.text('Credit/Debit Card');
      await tester.ensureVisible(option);
      await tester.tap(option);
      await tester.pump();
      final pay = find.byKey(const Key('activate_and_pay_button'));
      await tester.ensureVisible(pay);
      await tester.tap(pay);
      await tester.pump();
      await tester.pump();
      expect(find.text('Insufficient funds'), findsOneWidget);
      expect(find.text('Activate & Pay'), findsOneWidget);
    });

    testWidgets('onPay callback receives selected method when tapped', (tester) async {
      String? received;
      await tester.pumpWidget(createWidgetUnderTest(onPay: (method) => received = method));
      final option = find.text('EasyPaisa');
      await tester.ensureVisible(option);
      await tester.tap(option);
      await tester.pump();
      final pay = find.byKey(const Key('activate_and_pay_button'));
      await tester.ensureVisible(pay);
      await tester.tap(pay);
      await tester.pump();
      expect(received, 'EasyPaisa');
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
      expect(find.text('My Saved Payment Method'), findsOneWidget);
      expect(find.byKey(const Key('activate_and_pay_button')), findsOneWidget);
    });
  });
}

class _FakePaymentRepository implements PaymentRepository {
  final bool fail;
  final channels = <PaymentChannel>[];
  _FakePaymentRepository({this.fail = false});

  @override
  Future<Map<String, dynamic>> initiateOnlinePayment({required String sessionId, required PaymentChannel channel,
      required String mobileNumber, String? cnicLast4}) async {
    channels.add(channel);
    return fail ? {'status': 'FAILED', 'error_message': 'Insufficient funds'} : {'status': 'SUCCESS'};
  }

  @override
  Future<CashOtpModel> requestCashOtp(String sessionId, {double? totalPayable}) => throw UnimplementedError();

  @override
  Future<Map<String, dynamic>> getPaymentStatus(String transactionId) => throw UnimplementedError();
}
