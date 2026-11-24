import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/custom_text_field.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../scanner/presentation/widgets/reticle_overlay.dart';
import '../../data/repositories/guard_repository.dart';

/// Screen GUARD-02: Gate Guard QR Scanner (UI/Gate Dashboard/Scan.png)
/// Hardware-accelerated camera QR scanner for single-use exit receipts
/// with reticle overlay, torch toggle, camera switcher, and manual entry fallback.
class GuardScanScreen extends StatefulWidget {
  final GuardRepository? repository;
  final MobileScannerController? controller;
  final bool enableSimulation;
  final bool animateLaser;
  final String gateId;
  final void Function(Map<String, dynamic>)? onVerified;
  final void Function(Map<String, dynamic>)? onSecurityAlert;

  const GuardScanScreen({
    super.key,
    this.repository,
    this.controller,
    this.enableSimulation = false,
    this.animateLaser = true,
    this.gateId = 'Exit Gate #01',
    this.onVerified,
    this.onSecurityAlert,
  });

  @override
  State<GuardScanScreen> createState() => _GuardScanScreenState();
}

class _GuardScanScreenState extends State<GuardScanScreen> {
  late final MobileScannerController _controller;
  late final GuardRepository _repository;
  final TextEditingController _manualInputController = TextEditingController();

  bool _isTorchOn = false;
  bool _isVerifying = false;
  String? _errorMessage;
  DateTime? _lastScannedTime;

  @override
  void initState() {
    super.initState();
    _repository = widget.repository ?? DefaultGuardRepository();
    _controller = widget.controller ??
        MobileScannerController(
          detectionSpeed: DetectionSpeed.normal,
          facing: CameraFacing.back,
          torchEnabled: false,
        );
  }

  @override
  void dispose() {
    _manualInputController.dispose();
    if (widget.controller == null) {
      _controller.dispose();
    }
    super.dispose();
  }

  void _toggleTorch() {
    setState(() {
      _isTorchOn = !_isTorchOn;
    });
    if (!widget.enableSimulation) {
      try {
        _controller.toggleTorch().catchError((_) {});
      } catch (_) {}
    }
  }

  void _switchCamera() {
    if (!widget.enableSimulation) {
      try {
        _controller.switchCamera().catchError((_) {});
      } catch (_) {}
    }
  }

  Future<void> _handleQrDetected(String rawPayload) async {
    final now = DateTime.now();
    if (_lastScannedTime != null &&
        now.difference(_lastScannedTime!).inMilliseconds < 2000) {
      return; // 2-second debounce
    }
    _lastScannedTime = now;

    // Haptic feedback
    HapticFeedback.mediumImpact();

    await _processQrVerification(rawPayload);
  }

  Future<void> _processQrVerification(String payload) async {
    final cleanPayload = payload.trim();
    if (cleanPayload.isEmpty) {
      setState(() {
        _errorMessage = 'Please enter or scan a valid QR receipt payload';
      });
      return;
    }

    setState(() {
      _isVerifying = true;
      _errorMessage = null;
    });

    try {
      final result = await _repository.verifyReceipt(cleanPayload);
      setState(() {
        _isVerifying = false;
      });

      final isValid = result['isValid'] == true;
      final status = result['status'] as String? ?? 'UNPAID';

      if (isValid && status == 'PAID') {
        if (widget.onVerified != null) {
          widget.onVerified!(result);
        } else {
          _showVerifiedDialog(result);
        }
      } else {
        if (widget.onSecurityAlert != null) {
          widget.onSecurityAlert!(result);
        } else {
          _showSecurityAlertDialog(result);
        }
      }
    } catch (e) {
      setState(() {
        _isVerifying = false;
        _errorMessage = e.toString().replaceAll('Exception: ', '');
      });
    }
  }

  void _showVerifiedDialog(Map<String, dynamic> result) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.check_circle, color: AppColors.successGreen),
            SizedBox(width: 8),
            Text('EXIT VERIFIED'),
          ],
        ),
        content: Text(
          'Customer: ${result['customer_name'] ?? 'Verified'}\n'
          'Receipt: ${result['receipt_no'] ?? 'Valid'}\n'
          'Total: PKR ${(result['total_amount'] as num?)?.toStringAsFixed(2) ?? '2530.00'}',
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.of(ctx).pop();
              Navigator.of(context).pop(result);
            },
            child: const Text('ALLOW EXIT'),
          ),
        ],
      ),
    );
  }

  void _showSecurityAlertDialog(Map<String, dynamic> result) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.warning, color: AppColors.alertRed),
            SizedBox(width: 8),
            Text('SECURITY ALERT'),
          ],
        ),
        content: Text(
          'Receipt is UNPAID or INVALID!\nReason: ${result['reason'] ?? 'Loss Prevention Alert'}',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('DISMISS'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          // 1. Camera Viewfinder / Simulation
          if (widget.enableSimulation)
            Container(
              key: const Key('guard_simulated_camera_viewfinder'),
              color: Colors.black87,
              child: const Center(
                child: Text(
                  'Camera Viewfinder Active (Simulation Mode)',
                  style: TextStyle(color: Colors.white54),
                ),
              ),
            )
          else
            MobileScanner(
              controller: _controller,
              onDetect: (capture) {
                final barcodes = capture.barcodes;
                for (final barcode in barcodes) {
                  final raw = barcode.rawValue;
                  if (raw != null && raw.isNotEmpty && !_isVerifying) {
                    _handleQrDetected(raw);
                    break;
                  }
                }
              },
            ),

          // 2. Reticle Framing Overlay
          Positioned.fill(
            child: ReticleOverlay(
              scanWindowWidth: 260.0,
              scanWindowHeight: 260.0,
              reticleColor: AppColors.streamingGreen,
              animate: widget.animateLaser,
            ),
          ),

          // 3. Top Control Bar
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppDimensions.space16,
                vertical: AppDimensions.space12,
              ),
              child: Row(
                children: [
                  CircleAvatar(
                    backgroundColor: Colors.black54,
                    child: IconButton(
                      key: const Key('guard_scan_close_button'),
                      icon: const Icon(Icons.close, color: Colors.white),
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ),
                  const SizedBox(width: AppDimensions.space12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Text(
                          'Exit Turnstile Scanner',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          widget.gateId,
                          style: const TextStyle(
                            color: Colors.white70,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  CircleAvatar(
                    backgroundColor: Colors.black54,
                    child: IconButton(
                      key: const Key('guard_torch_toggle'),
                      icon: Icon(
                        _isTorchOn ? Icons.flash_on : Icons.flash_off,
                        color: _isTorchOn ? Colors.amber : Colors.white,
                      ),
                      onPressed: _toggleTorch,
                    ),
                  ),
                  const SizedBox(width: AppDimensions.space8),
                  CircleAvatar(
                    backgroundColor: Colors.black54,
                    child: IconButton(
                      key: const Key('guard_camera_switch'),
                      icon: const Icon(Icons.flip_camera_ios, color: Colors.white),
                      onPressed: _switchCamera,
                    ),
                  ),
                ],
              ),
            ),
          ),

          // 4. Instructions in Center
          Positioned(
            top: MediaQuery.of(context).size.height * 0.22,
            left: 20,
            right: 20,
            child: const Center(
              child: Text(
                'Align customer QR exit receipt inside the frame',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  shadows: [
                    Shadow(
                      color: Colors.black87,
                      blurRadius: 4,
                      offset: Offset(0, 1),
                    ),
                  ],
                ),
                textAlign: TextAlign.center,
              ),
            ),
          ),

          // 5. Bottom Manual Entry Fallback Sheet
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: _buildBottomManualEntryCard(),
          ),

          // 6. Loading Overlay
          if (_isVerifying)
            Container(
              key: const Key('guard_verifying_overlay'),
              color: Colors.black54,
              child: const Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(
                      color: AppColors.streamingGreen,
                    ),
                    SizedBox(height: 16),
                    Text(
                      'Verifying Cryptographic Receipt...',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildBottomManualEntryCard() {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppDimensions.space20,
        vertical: AppDimensions.space16,
      ),
      decoration: BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(AppDimensions.radiusLarge),
          topRight: Radius.circular(AppDimensions.radiusLarge),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.15),
            blurRadius: 10,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(
                Icons.keyboard,
                size: 18,
                color: AppColors.primaryNavy,
              ),
              const SizedBox(width: AppDimensions.space8),
              const Text(
                'Manual Receipt / Session ID Fallback',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppDimensions.space12),
          CustomTextField(
            key: const Key('guard_manual_qr_input'),
            hintText: 'Enter Session ID or Paste QR payload...',
            controller: _manualInputController,
            suffixIcon: _manualInputController.text.isNotEmpty
                ? IconButton(
                    key: const Key('clear_manual_qr_input'),
                    icon: const Icon(Icons.clear, size: 18),
                    onPressed: () {
                      _manualInputController.clear();
                      setState(() {});
                    },
                  )
                : null,
            onChanged: (_) => setState(() {}),
            onSubmitted: (val) => _processQrVerification(val),
          ),
          if (_errorMessage != null) ...[
            const SizedBox(height: AppDimensions.space8),
            Container(
              key: const Key('guard_scan_error_alert'),
              padding: const EdgeInsets.all(AppDimensions.space8),
              decoration: BoxDecoration(
                color: AppColors.alertLight,
                borderRadius: BorderRadius.circular(AppDimensions.radiusSmall),
              ),
              child: Text(
                _errorMessage!,
                style: const TextStyle(
                  color: AppColors.alertRed,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
          const SizedBox(height: AppDimensions.space12),
          PrimaryButton(
            key: const Key('guard_manual_verify_button'),
            label: 'Verify Exit Receipt',
            icon: const Icon(Icons.check_circle_outline, size: 18),
            isLoading: _isVerifying,
            onPressed: _isVerifying
                ? null
                : () => _processQrVerification(_manualInputController.text),
          ),
        ],
      ),
    );
  }
}
