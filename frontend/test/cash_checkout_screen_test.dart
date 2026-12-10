import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:scango/features/payment/presentation/screens/cash_checkout_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';

void main() {
  for (final tender in ['Cash', 'Physical card']) {
    testWidgets('$tender checkout shows receipt details, Handed Cash to Cashier, and Cancel', (tester) async {
      var checked = false;
      var cancelled = false;
      await tester.pumpWidget(MaterialApp(home: CashCheckoutScreen(
        session: const SessionModel(sessionId: 'ABCDEF', customerUid: 'user', customerName: 'Hayat', totalAmount: 1416),
        tender: tender,
        onStatusConfirmed: () => checked = true,
        onChangePaymentMethod: () => cancelled = true,
      )));
      expect(find.text('ABCDEF'), findsOneWidget);
      expect(find.text('Hayat'), findsOneWidget);
      expect(find.text('PKR 1416.00'), findsOneWidget);
      expect(find.textContaining('OTP'), findsNothing);
      expect(find.text('Handed Cash to Cashier'), findsOneWidget);
      expect(find.text('Cancel'), findsOneWidget);

      await tester.tap(find.text('Handed Cash to Cashier'));
      expect(checked, isTrue);

      await tester.tap(find.text('Cancel'));
      expect(cancelled, isTrue);
    });
  }

  testWidgets('extracts 6-digit cashier code from SE-XXXXXX-AU session ID', (tester) async {
    await tester.pumpWidget(const MaterialApp(
      home: CashCheckoutScreen(
        session: SessionModel(
          sessionId: 'SE-927789-AU',
          customerUid: 'user',
          customerName: 'Hayat',
          subtotal: 1200,
          totalAmount: 1200,
        ),
      ),
    ));

    expect(find.text('SE-927789-AU'), findsOneWidget);
    expect(find.text('Tell cashier code: 927789'), findsOneWidget);
    expect(find.text('PKR 1200.00'), findsOneWidget);
  });
}
