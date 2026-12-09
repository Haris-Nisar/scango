import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:scango/features/payment/presentation/screens/cash_checkout_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';

void main() {
  for (final tender in ['Cash', 'Physical card']) {
    testWidgets('$tender checkout shows the shopper and session ID', (tester) async {
      var checked = false;
      await tester.pumpWidget(MaterialApp(home: CashCheckoutScreen(
        session: const SessionModel(sessionId: 'ABCDEF', customerUid: 'user', customerName: 'Hayat', totalAmount: 1416),
        tender: tender, onStatusConfirmed: () => checked = true)));
      expect(find.text('ABCDEF'), findsOneWidget);
      expect(find.text('Hayat'), findsOneWidget);
      expect(find.text('PKR 1416.00'), findsOneWidget);
      expect(find.textContaining('OTP'), findsNothing);
      await tester.tap(find.text('View payment status'));
      expect(checked, isTrue);
    });
  }
}
