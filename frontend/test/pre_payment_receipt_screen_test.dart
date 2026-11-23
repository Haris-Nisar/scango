import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:scango/features/session/data/models/session_model.dart';
import 'package:scango/features/session/data/repositories/session_repository.dart';
import 'package:scango/features/session/presentation/bloc/session_bloc.dart';
import 'package:scango/features/session/presentation/bloc/session_event.dart';
import 'package:scango/features/session/presentation/bloc/session_state.dart';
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
    testWidgets('Renders Happy Mart store header, branch, and tax IDs', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('HAPPY MART'), findsOneWidget);
      expect(find.text('Sector F-7 Markaz, Islamabad'), findsOneWidget);
      expect(find.text('Tel: +92 51 111 222 333'), findsOneWidget);
      expect(find.text('STRN: 3277876123456 | NTN: 8934521-7'), findsOneWidget);
      expect(find.text('Bill Slip'), findsOneWidget);
      expect(find.text('Pre-Payment Review'), findsOneWidget);
      expect(find.text('UNPAID'), findsOneWidget);
    });

    testWidgets('Renders session metadata including session ID, customer, and terminal', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('SE-233689-AU'), findsWidgets);
      expect(find.text('Muhammad Salman'), findsOneWidget);
      expect(find.text('POS-ISB-001 (Self-Checkout)'), findsOneWidget);
      expect(find.text('UNPAID (Pending Payment)'), findsOneWidget);
    });

    testWidgets('Renders itemized table with barcodes, quantities, and line totals', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('ITEM'), findsOneWidget);
      expect(find.text('QTY x PRICE'), findsOneWidget);
      expect(find.text('TOTAL'), findsOneWidget);

      expect(find.text('Keratin Creamy Hair Mask'), findsOneWidget);
      expect(find.text('8964000123456'), findsOneWidget);
      expect(find.text('1 x 2000'), findsOneWidget);
      expect(find.text('PKR 2000'), findsOneWidget);

      expect(find.text('Olpers Milk 1L'), findsOneWidget);
      expect(find.text('8964000987654'), findsOneWidget);
      expect(find.text('2 x 250'), findsOneWidget);
      expect(find.text('PKR 500'), findsOneWidget);
    });

    testWidgets('Calculates and displays subtotal, 18% FBR GST, and grand total', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('Subtotal (Excl. Tax)'), findsOneWidget);
      expect(find.text('PKR 2500'), findsOneWidget);

      expect(find.text('FBR GST (18%)'), findsOneWidget);
      expect(find.text('PKR 450'), findsOneWidget);

      expect(find.text('Total Payable'), findsOneWidget);
      expect(find.byKey(const Key('receipt_grand_total')), findsOneWidget);
      expect(find.text('PKR 2950'), findsOneWidget);
      expect(find.text('3 items'), findsOneWidget);
    });

    testWidgets('Renders simulated barcode and FBR integration footer', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      expect(find.text('FBR Digitally Integrated Sales Invoice'), findsOneWidget);
      expect(find.text('Thank you for shopping at Happy Mart!'), findsOneWidget);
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

    testWidgets('Tapping default [Hand Cash] opens Cash Payment Request dialog', (tester) async {
      await tester.pumpWidget(createWidgetUnderTest());
      await tester.pumpAndSettle();

      final handCashBtn = find.byKey(const Key('hand_cash_button'));
      await tester.ensureVisible(handCashBtn);
      await tester.pumpAndSettle();

      await tester.tap(handCashBtn);
      await tester.pumpAndSettle();

      expect(find.text('Cash Payment Request'), findsOneWidget);
      expect(find.text('Session ID: SE-233689-AU'), findsOneWidget);
      expect(find.text('Total Amount Due: PKR 2950'), findsOneWidget);
      expect(find.text('Understood'), findsOneWidget);

      await tester.tap(find.text('Understood'));
      await tester.pumpAndSettle();
      expect(find.text('Cash Payment Request'), findsNothing);
    });

    testWidgets('CartReviewScreen navigates to PrePaymentReceiptScreen on checkout tap', (tester) async {
      final repository = DefaultSessionRepository(initialSession: testSession);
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

      final checkoutBtn = find.widgetWithText(ElevatedButton, 'Checkout (PKR 2950)');
      expect(checkoutBtn, findsOneWidget);

      await tester.tap(checkoutBtn);
      await tester.pumpAndSettle();

      expect(find.byType(PrePaymentReceiptScreen), findsOneWidget);
      expect(find.text('HAPPY MART'), findsOneWidget);
      expect(find.text('Total Payable'), findsOneWidget);
      expect(find.text('PKR 2950'), findsWidgets);

      // Verify back navigation works
      final backBtn = find.byKey(const Key('pre_payment_back_button'));
      expect(backBtn, findsOneWidget);
      await tester.tap(backBtn);
      await tester.pumpAndSettle();

      expect(find.byType(PrePaymentReceiptScreen), findsNothing);
      expect(find.byType(CartReviewScreen), findsOneWidget);
    });
  });

  group('SessionRepository & SessionBloc Checkout Validation Tests', () {
    test('validateAndFreezeCart updates status to PENDING_PAYMENT and locks cart', () async {
      final repository = DefaultSessionRepository(initialSession: testSession);

      final frozen = await repository.validateAndFreezeCart('SE-233689-AU');
      expect(frozen.status, 'PENDING_PAYMENT');
      expect(frozen.isLocked, isTrue);
      expect(frozen.totalAmount, 2950.0);
    });

    test('SessionBloc handles SessionCheckoutValidateRequested event', () async {
      final repository = DefaultSessionRepository(initialSession: testSession);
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
