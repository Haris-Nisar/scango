import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../../../../core/checkout_api.dart';
import 'package:flutter/services.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../catalog/data/models/product_model.dart';
import '../../../catalog/data/repositories/product_repository.dart';
import '../widgets/add_to_cart_sheet.dart';
import '../widgets/manual_barcode_sheet.dart';
import '../widgets/reticle_overlay.dart';
import '../../../../core/widgets/session_title.dart';

/// Screen CUST-08: Barcode Camera Scanner (UI/Mobile/Scan.png)
/// Hardware-accelerated camera viewfinder with blue reticle overlay, torch toggle,
/// haptic feedback, 1.5-second debounce logic, and seamless transition to product
/// lookup and Add to Cart modal (CUST-10).
class ScanScreen extends StatefulWidget {
  final ValueChanged<String>? onBarcodeScanned;
  final VoidCallback? onManualEntryTap;
  final MobileScannerController? controller;
  final bool enableSimulation;
  final bool animateLaser;
  final int debounceCooldownMs;
  final DateTime Function()? clock;
  final ProductRepository? productRepository;
  final FutureOr<void> Function(ProductModel product, int quantity, String notes)? onAddToCart;
  final void Function(ProductModel product)? onProductResolved;
  final bool? autoLookupProduct;
  final String? sessionId;

  const ScanScreen({
    super.key,
    this.onBarcodeScanned,
    this.onManualEntryTap,
    this.controller,
    this.enableSimulation = false,
    this.animateLaser = true,
    this.debounceCooldownMs = 1500,
    this.clock,
    this.productRepository,
    this.onAddToCart,
    this.onProductResolved,
    this.autoLookupProduct,
    this.sessionId,
  });

  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  late final MobileScannerController _controller;
  late final ProductRepository _productRepository;
  bool _isTorchOn = false;
  bool _isLookingUp = false;
  bool _handlingScan = false;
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
    _productRepository = widget.productRepository ?? DefaultProductRepository();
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
    if (cleanCode.isEmpty || _handlingScan) return;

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
    }

    final shouldLookup = widget.autoLookupProduct ??
        (widget.onAddToCart != null ||
            widget.onProductResolved != null ||
            widget.onBarcodeScanned == null);

    if (shouldLookup) {
      _lookupProductAndShowModal(cleanCode);
    } else if (widget.onBarcodeScanned == null) {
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

  Future<void> _lookupProductAndShowModal(String barcode) async {
    _handlingScan = true;
    setState(() {
      _isLookingUp = true;
    });

    try {
      final product = await _productRepository.getProductByBarcode(barcode);

      if (!mounted) return;

      setState(() => _isLookingUp = false);
      if (product != null) {
        widget.onProductResolved?.call(product);
        final added = await AddToCartSheet.show(
          context,
          product: product,
          onAddToCart: widget.onAddToCart,
        );
        if (mounted && added == true) Navigator.of(context).maybePop();
      } else {
        await _showProductNotFoundDialog(barcode);
      }
    } catch (error) {
      if (!mounted) return;
      setState(() => _isLookingUp = false);
      await showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Could not look up product'),
          content: Text(error is CheckoutException ? error.message
              : 'The catalogue lookup could not be completed. Please scan again.'),
          actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('OK'))],
        ),
      );
    } finally {
      _handlingScan = false;
      if (mounted) setState(() => _isLookingUp = false);
    }
  }

  Future<void> _showProductNotFoundDialog(String barcode) async {
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
        ),
        title: const Row(
          children: [
            Icon(Icons.error_outline_rounded, color: AppColors.alertRed, size: 24),
            SizedBox(width: AppDimensions.space8),
            Text(
              'Product Not Found',
              style: TextStyle(
                color: AppColors.primaryNavy,
                fontSize: 18.0,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        content: Text(
          'Barcode "$barcode" is not registered in the store catalog. Please ask store staff for assistance.',
          style: const TextStyle(
            color: AppColors.textSecondary,
            fontSize: 14.0,
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text(
              'OK',
              style: TextStyle(
                color: AppColors.primaryNavy,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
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

          // 3. Top Action Controls (Matching Panel 2: Close X, Center "Scan Product", Torch)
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

                  // Center Title: Scan Product
                  SessionTitle(
                    title: 'Scan Product',
                    sessionId: widget.sessionId,
                    titleColor: Colors.white,
                    sessionColor: Colors.lightGreenAccent,
                    alignment: CrossAxisAlignment.center,
                  ),

                  // Right Controls (Flashlight)
                  _buildCircleButton(
                    icon: _isTorchOn
                        ? Icons.flash_on_rounded
                        : Icons.flash_off_rounded,
                    tooltip: 'Toggle Flashlight',
                    color: _isTorchOn ? AppColors.warningAmber : Colors.white,
                    onPressed: _toggleTorch,
                  ),
                ],
              ),
            ),
          ),

          // 4. Center-Bottom Instructions & Manual Entry Button (Panel 2)
          Positioned(
            left: AppDimensions.paddingLarge,
            right: AppDimensions.paddingLarge,
            bottom: AppDimensions.space40,
            child: SafeArea(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Plain centered instruction text matching Panel 2
                  const Text(
                    'Position Barcode within the frame',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 14.0,
                      fontWeight: FontWeight.w500,
                      letterSpacing: 0.2,
                    ),
                  ),

                  const SizedBox(height: AppDimensions.space24),

                  // Manual Barcode Entry Button - Solid Navy #1A3D63 (Panel 2)
                  GestureDetector(
                    onTap: () {
                      if (widget.onManualEntryTap != null) {
                        widget.onManualEntryTap!();
                      } else {
                        _showManualEntryModal(context);
                      }
                    },
                    child: Container(
                      height: 50,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: const Color(0xFF1A3D63),
                        borderRadius: BorderRadius.circular(14),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.3),
                            blurRadius: 8,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      alignment: Alignment.center,
                      child: const Text(
                        'Enter Manually',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 0.3,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // 5. Product Lookup Loading Overlay
          if (_isLookingUp)
            Container(
              color: Colors.black54,
              child: Center(
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppDimensions.paddingLarge,
                    vertical: AppDimensions.space20,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.cardWhite,
                    borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.15),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: const Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      CircularProgressIndicator(
                        color: AppColors.primaryNavy,
                        strokeWidth: 3,
                      ),
                      SizedBox(height: AppDimensions.space16),
                      Text(
                        'Looking up product...',
                        style: TextStyle(
                          color: AppColors.primaryNavy,
                          fontSize: 14.0,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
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
