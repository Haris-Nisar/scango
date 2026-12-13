import 'support/session_gateway.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/presentation/bloc/session_bloc.dart';
import 'package:scango/features/session/presentation/bloc/session_event.dart';
import 'package:scango/features/session/presentation/bloc/session_state.dart';
import 'package:scango/features/payment/presentation/screens/payment_method_screen.dart';
import 'package:scango/features/session/presentation/screens/cart_review_screen.dart';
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
    startTime: DateTime(2026, 11, 23, 14, 30),
    updatedAt: DateTime(2026, 11, 23, 14, 45),
  );

  Widget createWidgetUnderTest({
    SessionModel? session,
    VoidCallback? onOnlinePay,
    VoidCallback? onHandCash,
  }) {
    return MaterialApp(
      home: PrePaymentReceiptScreen(
        session: session ?? testSession,
        onOnlinePay: onOnlinePay,
        onHandCash: onHandCash,
      ),
    );
  }

  group('SG-029: Pre-Payment Thermal Bill Slip View Tests', () {
    testWidgets('shows the pending session and customer before settlement', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      for (final value in ['HAPPY MART', testSession.sessionId, testSession.customerName, 'Pending payment']) {
        expect(find.text(value), findsOneWidget);
      }
    });

    testWidgets('itemizes the frozen cart and reconciles tax and total', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      for (final value in ['Keratin Creamy Hair Mask', 'Rs.2000.00', 'Olpers Milk 1L', 'Rs.500.00',
          'Subtotal: Rs.2500.00', 'Tax: Rs.450.00', 'Rs.2950.00']) {
        expect(find.text(value), findsOneWidget);
      }
    });

    testWidgets('Dual CTA [Online Pay] triggers callback', (tester) async {
      bool onlinePayClicked = false;
      await tester.pumpWidget(createWidgetUnderTest(
        onOnlinePay: () => onlinePayClicked = true,
      ));
      await tester.pumpAndSettle();

      final onlinePayBtn = find.byKey(const Key('online_pay_button'));
      expect(onlinePayBtn, findsOneWidget);

      await tester.ensureVisible(onlinePayBtn);
      await tester.pumpAndSettle();

      await tester.tap(onlinePayBtn);
      await tester.pumpAndSettle();

      expect(onlinePayClicked, isTrue);
    });

    testWidgets('Dual CTA [Hand Cash] triggers callback or displays cash dialog', (tester) async {
      bool handCashClicked = false;
      await tester.pumpWidget(createWidgetUnderTest(
        onHandCash: () => handCashClicked = true,
      ));
      await tester.pumpAndSettle();

      final handCashBtn = find.byKey(const Key('hand_cash_button'));
      expect(handCashBtn, findsOneWidget);

      await tester.ensureVisible(handCashBtn);
      await tester.pumpAndSettle();

      await tester.tap(handCashBtn);
      await tester.pumpAndSettle();

      expect(handCashClicked, isTrue);
    });

    testWidgets('Hand Cash opens cashier checkout', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      final handCash = find.byKey(const Key('hand_cash_button'));
      await tester.ensureVisible(handCash);
      await tester.tap(handCash);
      await tester.pumpAndSettle();
      expect(find.text('Pay at the counter'), findsOneWidget);
    });

    testWidgets('CartReviewScreen navigates to PaymentMethodScreen on Online Payment tap', (tester) async {
      final repository = sessionGateway(initialSession: testSession);
      final sessionBloc = SessionBloc(sessionRepository: repository);

      await tester.pumpWidget(
        MaterialApp(
          home: BlocProvider.value(
            value: sessionBloc,
            child: CartReviewScreen(initialSession: testSession),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final checkoutBtn = find.text('Checkout');
      expect(checkoutBtn, findsOneWidget);

      await tester.tap(checkoutBtn);
      await tester.pumpAndSettle();
      await tester.tap(find.text('Continue'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 100));
      expect(find.text('Receipt Generation in Progress'), findsOneWidget);
      await tester.pumpAndSettle();
      expect(find.text('Receipt Generated Successfully'), findsOneWidget);
      await tester.pump(const Duration(seconds: 1));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Online Pay'));
      await tester.tap(find.text('Online Pay'));
      await tester.pumpAndSettle();

      expect(find.byType(PaymentMethodScreen), findsOneWidget);
      expect(find.text('Select Payment Method'), findsOneWidget);

      // Verify back navigation works
      final backBtn = find.byKey(const Key('payment_method_back_button'));
      expect(backBtn, findsOneWidget);
      await tester.tap(backBtn);
      await tester.pumpAndSettle();

      expect(find.byType(PaymentMethodScreen), findsNothing);
      expect(find.byType(PrePaymentReceiptScreen), findsOneWidget);
    });
  });

  group('SessionRepository & SessionBloc Checkout Validation Tests', () {
    test('validateAndFreezeCart updates status to PENDING_PAYMENT and locks cart', () async {
      final repository = sessionGateway(initialSession: testSession);

      final frozen = await repository.validateAndFreezeCart('SE-233689-AU');
      expect(frozen.status, 'PENDING_PAYMENT');
      expect(frozen.isLocked, isTrue);
      expect(frozen.totalAmount, 2950.0);
    });

    test('SessionBloc handles SessionCheckoutValidateRequested event', () async {
      final repository = sessionGateway(initialSession: testSession);
      final bloc = SessionBloc(sessionRepository: repository);

      expectLater(
        bloc.stream,
        emitsInOrder([
          isA<SessionLoading>(),
          isA<SessionActive>().having(
            (s) => s.session.status,
            'status',
            'PENDING_PAYMENT',
          ),
        ]),
      );

      bloc.add(const SessionCheckoutValidateRequested(sessionId: 'SE-233689-AU'));
    });
  });
}
