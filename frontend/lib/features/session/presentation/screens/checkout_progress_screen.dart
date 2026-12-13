import 'package:material_ui/material_ui.dart';
import '../../data/models/session_model.dart';

class CheckoutProgressScreen extends StatefulWidget {
  final Future<SessionModel> Function() prepareReceipt;
  const CheckoutProgressScreen({super.key, required this.prepareReceipt});

  @override
  State<CheckoutProgressScreen> createState() => _CheckoutProgressScreenState();
}

class _CheckoutProgressScreenState extends State<CheckoutProgressScreen> {
  bool _ready = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _prepare();
  }

  Future<void> _prepare() async {
    try {
      final entrance = Future<void>.delayed(const Duration(milliseconds: 500));
      final receipt = await widget.prepareReceipt();
      await entrance;
      if (!mounted || ModalRoute.of(context)?.isCurrent != true) return;
      setState(() => _ready = true);
      await Future<void>.delayed(const Duration(milliseconds: 1000));
      if (mounted && ModalRoute.of(context)?.isCurrent == true) {
        Navigator.pop(context, receipt);
      }
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF1A3D63);
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(child: Center(child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (_error != null)
            const Icon(Icons.error_outline, color: navy, size: 60)
          else
            SizedBox.square(
              dimension: 68,
              child: _ready
                  ? TweenAnimationBuilder<double>(
                      tween: Tween(begin: 0.45, end: 1.0),
                      duration: MediaQuery.disableAnimationsOf(context)
                          ? Duration.zero
                          : const Duration(milliseconds: 550),
                      curve: Curves.easeOutBack,
                      builder: (_, scale, badge) =>
                          Transform.scale(scale: scale, child: badge),
                      child: const Icon(Icons.check_circle, color: navy, size: 68),
                    )
                  : const _ReceiptLoader(),
            ),
          const SizedBox(height: 32),
          Semantics(liveRegion: true, child: Text(
            _error != null ? 'Checkout failed' : _ready
                ? 'Receipt Generated Successfully' : 'Receipt Generation in Progress',
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: navy),
          )),
          const SizedBox(height: 6),
          Text(_error ?? (_ready ? 'Opening your receipt...' : 'Please wait while we verify your cart.'),
              textAlign: TextAlign.center),
          if (_error != null)
            TextButton(onPressed: () => Navigator.pop(context), child: const Text('Back to cart')),
        ]),
      ))),
    );
  }
}

class _ReceiptLoader extends StatefulWidget {
  const _ReceiptLoader();

  @override
  State<_ReceiptLoader> createState() => _ReceiptLoaderState();
}

class _ReceiptLoaderState extends State<_ReceiptLoader> with SingleTickerProviderStateMixin {
  late final AnimationController _pulse = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
    lowerBound: 0.92,
    upperBound: 1.0,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _pulse.value = 1.0;
    } else if (!_pulse.isAnimating) {
      _pulse.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ScaleTransition(
      scale: _pulse,
      child: Image.asset(
        'assets/images/receipt_generation_loader.png',
        width: 68,
        height: 68,
        fit: BoxFit.contain,
      ),
    );
  }
}
