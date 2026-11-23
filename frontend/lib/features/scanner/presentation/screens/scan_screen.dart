import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import '../widgets/manual_barcode_sheet.dart';
import '../widgets/reticle_overlay.dart';

/// Screen CUST-08: Barcode Camera Scanner (UI/Mobile/Scan.png)
/// Hardware-accelerated camera viewfinder with blue reticle overlay, torch toggle,
/// haptic feedback, and 1.5-second debounce logic.
class ScanScreen extends StatefulWidget {
  final ValueChanged<String>? onBarcodeScanned;
  final VoidCallback? onManualEntryTap;
  final MobileScannerController? controller;
  final bool enableSimulation;
  final bool animateLaser;
  final int debounceCooldownMs;
  final DateTime Function()? clock;

  const ScanScreen({
    super.key,
    this.onBarcodeScanned,
    this.onManualEntryTap,
    this.controller,
    this.enableSimulation = false,
    this.animateLaser = true,
    this.debounceCooldownMs = 1500,
    this.clock,
  });

  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  late final MobileScannerController _controller;
  bool _isTorchOn = false;
  DateTime? _lastScannedTime;

  @override
  void initState() {
    super.initState();
    _controller = widget.controller ??
        MobileScannerController(
          detectionSpeed: DetectionSpeed.normal,
          facing: CameraFacing.back,
          torchEnabled: false,
        );
  }

  @override
  void dispose() {
    if (widget.controller == null) {
      _controller.dispose();
    }
    super.dispose();
  }

  void _handleBarcodeDetection(String rawCode) {
    final cleanCode = rawCode.trim();
    if (cleanCode.isEmpty) return;

    final now = widget.clock?.call() ?? DateTime.now();
    if (_lastScannedTime != null &&
        now.difference(_lastScannedTime!).inMilliseconds < widget.debounceCooldownMs) {
      // Debounce: ignore repeated detections within cooldown
      return;
    }

    _lastScannedTime = now;

    // Emit haptic tactile feedback (Acceptance Criteria SG-021)
    HapticFeedback.mediumImpact();

    if (widget.onBarcodeScanned != null) {
      widget.onBarcodeScanned!(cleanCode);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Scanned Barcode: $cleanCode'),
          behavior: SnackBarBehavior.floating,
          backgroundColor: AppColors.primaryNavy,
          duration: const Duration(seconds: 1),
        ),
      );
    }
  }

  Future<void> _toggleTorch() async {
    try {
      await _controller.toggleTorch();
      setState(() {
        _isTorchOn = !_isTorchOn;
      });
    } catch (_) {
      setState(() {
        _isTorchOn = !_isTorchOn;
      });
    }
  }

  Future<void> _switchCamera() async {
    try {
      await _controller.switchCamera();
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        fit: StackFit.expand,
        children: [
          // 1. Camera Viewfinder or Simulation
          if (!widget.enableSimulation)
            MobileScanner(
              controller: _controller,
              onDetect: (BarcodeCapture capture) {
                for (final barcode in capture.barcodes) {
                  final raw = barcode.rawValue;
                  if (raw != null) {
                    _handleBarcodeDetection(raw);
                    break;
                  }
                }
              },
              errorBuilder: (context, error) {
                return _buildErrorOrSimulationView();
              },
            )
          else
            _buildErrorOrSimulationView(),

          // 2. Custom Blue Reticle Overlay with Animated Laser Line (IgnorePointer allows camera focus taps)
          IgnorePointer(
            child: ReticleOverlay(
              scanWindowWidth: 280.0,
              scanWindowHeight: 220.0,
              animate: widget.animateLaser,
            ),
          ),

          // 3. Top Action Controls (Close, Torch, Camera Switch)
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppDimensions.paddingMedium,
                vertical: AppDimensions.space12,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  // Close Button (X)
                  _buildCircleButton(
                    icon: Icons.close_rounded,
                    tooltip: 'Close Scanner',
                    onPressed: () => Navigator.of(context).pop(),
                  ),

                  // Right Controls (Flashlight & Camera Flip)
                  Row(
                    children: [
                      _buildCircleButton(
                        icon: _isTorchOn
                            ? Icons.flash_on_rounded
                            : Icons.flash_off_rounded,
                        tooltip: 'Toggle Flashlight',
                        color: _isTorchOn ? AppColors.warningAmber : Colors.white,
                        onPressed: _toggleTorch,
                      ),
                      const SizedBox(width: AppDimensions.space12),
                      _buildCircleButton(
                        icon: Icons.flip_camera_ios_rounded,
                        tooltip: 'Switch Camera',
                        onPressed: _switchCamera,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          // 4. Center-Bottom Instructions & Manual Entry Button
          Positioned(
            left: AppDimensions.paddingLarge,
            right: AppDimensions.paddingLarge,
            bottom: AppDimensions.space40,
            child: SafeArea(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Instruction Card
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppDimensions.paddingMedium,
                      vertical: AppDimensions.space8,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.65),
                      borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.2),
                        width: 1,
                      ),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.qr_code_scanner_rounded,
                          size: 16,
                          color: Color(0xFF38BDF8),
                        ),
                        SizedBox(width: 8),
                        Text(
                          'Position Barcode within the frame',
                          style: TextStyle(
                            color: AppColors.textWhite,
                            fontSize: 13.0,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: AppDimensions.space24),

                  // Manual Barcode Entry Button (CUST-08 -> CUST-09)
                  PrimaryButton(
                    label: 'Enter Manually',
                    isOutlined: true,
                    backgroundColor: Colors.white,
                    textColor: Colors.white,
                    icon: const Icon(
                      Icons.keyboard_outlined,
                      color: Colors.white,
                      size: 20,
                    ),
                    onPressed: () {
                      if (widget.onManualEntryTap != null) {
                        widget.onManualEntryTap!();
                      } else {
                        _showManualEntryModal(context);
                      }
                    },
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showManualEntryModal(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => ManualBarcodeSheet(
        onBarcodeSubmitted: (barcode) {
          Navigator.of(ctx).pop();
          _handleBarcodeDetection(barcode);
        },
      ),
    );
  }

  Widget _buildCircleButton({
    required IconData icon,
    required String tooltip,
    required VoidCallback onPressed,
    Color color = Colors.white,
  }) {
    return Container(
      width: 44,
      height: 44,
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.5),
        shape: BoxShape.circle,
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.2),
          width: 1,
        ),
      ),
      child: IconButton(
        icon: Icon(icon, color: color, size: 22),
        tooltip: tooltip,
        onPressed: onPressed,
      ),
    );
  }

  Widget _buildErrorOrSimulationView() {
    return Container(
      color: const Color(0xFF0F172A),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.camera_alt_outlined,
              size: 56,
              color: Colors.white.withValues(alpha: 0.5),
            ),
            const SizedBox(height: AppDimensions.space12),
            Text(
              'Camera Viewfinder Active',
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.8),
                fontSize: 16,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Scanning for EAN-13 retail barcodes',
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.5),
                fontSize: 13,
              ),
            ),
            if (widget.enableSimulation) ...[
              const SizedBox(height: AppDimensions.space20),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF38BDF8),
                  foregroundColor: AppColors.primaryDark,
                ),
                onPressed: () => _handleBarcodeDetection('8964000101114'),
                icon: const Icon(Icons.check_circle_outline_rounded, size: 18),
                label: const Text('Simulate Shan Biryani Scan'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
