import 'package:material_ui/material_ui.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../../../core/checkout_api.dart';
import '../../../../core/widgets/circular_back_button.dart';
import '../../../session/data/models/session_model.dart';

class GateQrScanScreen extends StatefulWidget {
  final SessionModel session;
  const GateQrScanScreen({super.key, required this.session});

  @override
  State<GateQrScanScreen> createState() => _GateQrScanScreenState();
}

class _GateQrScanScreenState extends State<GateQrScanScreen> {
  static const Color brandNavy = Color(0xFF1A3D63);
  final MobileScannerController _controller = MobileScannerController(
    detectionSpeed: DetectionSpeed.normal,
    facing: CameraFacing.back,
  );
  final TextEditingController _manualCode = TextEditingController();
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _controller.dispose();
    _manualCode.dispose();
    super.dispose();
  }

  Future<void> _submitGateQr(String rawQr) async {
    final code = rawQr.trim();
    if (code.isEmpty || _submitting) return;
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final result = await CheckoutApi().request('POST', '/gate/check-in', data: {
        'session_id': widget.session.sessionId,
        'gate_qr': code,
      });
      final expectedGate = code.toUpperCase().replaceFirst(RegExp(r'^SCANGO_GATE:'), '');
      final accepted = result['status'] == 'PAID' &&
          result['gate_status'] == 'AT_GATE' && result['gate_id'] == expectedGate;
      final cleared = result['status'] == 'EXIT_CLEARED' && result['gate_status'] == 'CLEARED';
      if (result['session_id'] != widget.session.sessionId || (!accepted && !cleared)) {
        throw const CheckoutException('The gate could not confirm this receipt. Please try again.');
      }
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _error = e is CheckoutException && e.code == 'RESOURCE_NOT_FOUND'
            ? 'Gate check-in is unavailable. Please ask the gate officer for help.'
            : e.toString().replaceFirst('Exception: ', '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: brandNavy,
        centerTitle: true,
        leading: CircularBackButton(onPressed: () => Navigator.of(context).pop(false)),
        title: const Text(
          'Scan Gate QR Code',
          style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: Stack(
              children: [
                MobileScanner(
                  controller: _controller,
                  onDetect: (capture) {
                    if (_submitting) return;
                    for (final barcode in capture.barcodes) {
                      final val = barcode.rawValue;
                      if (val != null && val.trim().isNotEmpty) {
                        _submitGateQr(val);
                        break;
                      }
                    }
                  },
                ),
                Center(
                  child: Container(
                    width: 240,
                    height: 240,
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.white, width: 2.5),
                      borderRadius: BorderRadius.circular(18),
                    ),
                  ),
                ),
                if (_submitting)
                  Container(
                    color: Colors.black54,
                    child: const Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          CircularProgressIndicator(color: Colors.white),
                          SizedBox(height: 12),
                          Text(
                            'Sending receipt to Gate Counter...',
                            style: TextStyle(color: Colors.white, fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
            child: SafeArea(
              top: false,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text(
                    'Point your camera at the QR code on the Exit Gate Counter',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: brandNavy),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      _error!,
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 12.5, color: Colors.red, fontWeight: FontWeight.w500),
                    ),
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _manualCode,
                          decoration: const InputDecoration(
                            hintText: 'Or enter gate code (e.g. GATE-01)',
                            isDense: true,
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: brandNavy,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                        ),
                        onPressed: _submitting ? null : () => _submitGateQr(_manualCode.text),
                        child: const Text('Submit'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
