import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../receipt/presentation/screens/ending_greeting_screen.dart';
import 'package:intl/intl.dart';
import '../../data/models/session_model.dart';
import '../../data/repositories/session_repository.dart';

/// Screen: Receipt Generation & Verification Processing (Matching Image 2)
class PaymentProcessingWaitingScreen extends StatefulWidget {
  final String sessionId;
  final SessionModel? initialSession;
  final SessionRepository? sessionRepository;
  final void Function(SessionModel paidSession)? onPaymentCompleted;
  final VoidCallback? onBack;

  static const Color brandNavy = Color(0xFF1A3D63);

  const PaymentProcessingWaitingScreen({
    super.key,
    required this.sessionId,
    this.initialSession,
    this.sessionRepository,
    this.onPaymentCompleted,
    this.onBack,
  });

  @override
  State<PaymentProcessingWaitingScreen> createState() =>
      _PaymentProcessingWaitingScreenState();
}

class _PaymentProcessingWaitingScreenState extends State<PaymentProcessingWaitingScreen> {
  late final SessionRepository _repository;
  StreamSubscription<SessionModel>? _subscription;
  Timer? _autoNavigateTimer;
  SessionModel? _session;
  bool _confirmed = false;
  bool _refreshing = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _session = widget.initialSession;
    _repository = widget.sessionRepository ?? DefaultSessionRepository();
    try {
      _subscription = _repository.streamSession(widget.sessionId).listen(_update, onError: (_) => _unavailable());
    } catch (_) {
      _unavailable();
    }
  }

  void _unavailable() {
    if (mounted && !_confirmed) setState(() => _error = 'Unable to confirm payment. Please check again.');
  }

  void _update(SessionModel session) {
    if (!mounted || session.sessionId != widget.sessionId || _confirmed) return;
    setState(() {
      _session = session;
      _confirmed = session.isPaid;
      _error = session.payment?['status'] == 'FAILED' ? 'Payment declined. Return to checkout to try again.' : null;
    });
    if (_confirmed) {
      if (widget.onPaymentCompleted != null) {
        widget.onPaymentCompleted!.call(session);
      } else {
        _autoNavigateTimer?.cancel();
        _autoNavigateTimer = Timer(const Duration(milliseconds: 700), () {
          if (!mounted) return;
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (_) => EndingGreetingScreen(
                session: _session!,
                initialStage: GreetingStage.amountPaidSuccess,
              ),
            ),
          );
        });
      }
    }
  }

  Future<void> _refresh() async {
    setState(() => _refreshing = true);
    try {
      final current = await _repository.getSessionById(widget.sessionId);
      if (current != null) _update(current);
    } catch (_) {
      _unavailable();
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  @override
  void dispose() {
    _autoNavigateTimer?.cancel();
    _subscription?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final total = NumberFormat('#,##0.00').format(_session?.totalAmount ?? 0);
    return Scaffold(
      appBar: AppBar(title: const Text('Verification Processing'), leading: BackButton(
        key: const Key('processing_back_button'), onPressed: widget.onBack ?? () => Navigator.maybePop(context))),
      body: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
        if (_confirmed) const Icon(Icons.check_circle_rounded, size: 64) else if (_error == null) const CircularProgressIndicator(),
        const SizedBox(height: 20),
        Text(_confirmed ? 'Payment confirmed' : 'Waiting for payment confirmation', style: Theme.of(context).textTheme.titleLarge),
        Text(widget.sessionId),
        Text('PKR $total'),
        if (_error != null) Text(_error!),
        if (_confirmed)
          FilledButton(key: const Key('view_digital_receipt_button'), onPressed: () => Navigator.pushReplacement(context,
            MaterialPageRoute(builder: (_) => EndingGreetingScreen(
              session: _session!,
              initialStage: GreetingStage.amountPaidSuccess,
            ))),
            child: const Text('Proceed to Gate Counter'))
        else
          TextButton(key: const Key('check_status_now_button'), onPressed: _refreshing ? null : _refresh,
            child: const Text('Check payment status')),
      ])),
    );
  }
}
