import 'package:material_ui/material_ui.dart';
import '../../../session/data/models/session_model.dart';
import '../../../session/presentation/screens/payment_processing_waiting_screen.dart';

class CashCheckoutScreen extends StatelessWidget {
  final SessionModel session;
  final String? tender;
  final VoidCallback? onChangePaymentMethod;
  final VoidCallback? onStatusConfirmed;

  const CashCheckoutScreen({super.key, required this.session, this.tender,
    this.onChangePaymentMethod, this.onStatusConfirmed});

  @override
  Widget build(BuildContext context) {
    final method = tender ?? 'Cash or physical card';
    return Scaffold(
      appBar: AppBar(title: const Text('Pay at the counter'), leading: BackButton(
        onPressed: onChangePaymentMethod ?? () => Navigator.maybePop(context))),
      body: SafeArea(child: ListView(padding: const EdgeInsets.all(24), children: [
        const Text('Show this session ID to your cashier'),
        SelectableText(session.sessionId, style: Theme.of(context).textTheme.displaySmall),
        const Divider(),
        ListTile(title: const Text('Shopper'), subtitle: Text(session.customerName)),
        ListTile(title: Text(method), subtitle: Text('PKR ${session.totalAmount.toStringAsFixed(2)}')),
        const Text('The cashier will look up your bill and confirm payment after taking cash or processing your card on the terminal.'),
        const SizedBox(height: 24),
        FilledButton(onPressed: onStatusConfirmed ?? () => Navigator.push(context, MaterialPageRoute(
          builder: (_) => PaymentProcessingWaitingScreen(sessionId: session.sessionId, initialSession: session))),
          child: const Text('View payment status')),
      ])),
    );
  }
}
