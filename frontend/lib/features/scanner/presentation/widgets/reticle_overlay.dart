import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';

/// Reticle framing guide overlay with animated scanning laser line
/// Matching UI/Mobile/Scan.png (CUST-08)
class ReticleOverlay extends StatefulWidget {
  final double scanWindowWidth;
  final double scanWindowHeight;
  final double cornerLength;
  final double cornerWidth;
  final double borderRadius;
  final Color reticleColor;
  final bool animate;

  const ReticleOverlay({
    super.key,
    this.scanWindowWidth = 280.0,
    this.scanWindowHeight = 220.0,
    this.cornerLength = 32.0,
    this.cornerWidth = 4.0,
    this.borderRadius = 16.0,
    this.reticleColor = const Color(0xFF38BDF8), // Bright Blue
    this.animate = true,
  });

  @override
  State<ReticleOverlay> createState() => _ReticleOverlayState();
}

class _ReticleOverlayState extends State<ReticleOverlay>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animController;
  late final Animation<double> _laserAnimation;

  @override
  void initState() {
    super.initState();
    _animController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2000),
    );

    if (widget.animate) {
      _animController.repeat(reverse: true);
    }

    _laserAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _animController, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _animController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _laserAnimation,
      builder: (context, _) {
        return CustomPaint(
          size: Size.infinite,
          painter: _ReticlePainter(
            scanWindowWidth: widget.scanWindowWidth,
            scanWindowHeight: widget.scanWindowHeight,
            cornerLength: widget.cornerLength,
            cornerWidth: widget.cornerWidth,
            borderRadius: widget.borderRadius,
            reticleColor: widget.reticleColor,
            laserPosition: _laserAnimation.value,
          ),
        );
      },
    );
  }
}

class _ReticlePainter extends CustomPainter {
  final double scanWindowWidth;
  final double scanWindowHeight;
  final double cornerLength;
  final double cornerWidth;
  final double borderRadius;
  final Color reticleColor;
  final double laserPosition;

  _ReticlePainter({
    required this.scanWindowWidth,
    required this.scanWindowHeight,
    required this.cornerLength,
    required this.cornerWidth,
    required this.borderRadius,
    required this.reticleColor,
    required this.laserPosition,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final scanRect = Rect.fromCenter(
      center: Offset(size.width / 2, size.height / 2 - 30),
      width: scanWindowWidth,
      height: scanWindowHeight,
    );

    // 1. Semi-transparent backdrop with clear window
    final backgroundPaint = Paint()
      ..color = Colors.black.withValues(alpha: 0.6)
      ..style = PaintingStyle.fill;

    final backgroundPath = Path()
      ..addRect(Rect.fromLTWH(0, 0, size.width, size.height));
    final windowPath = Path()
      ..addRRect(RRect.fromRectAndRadius(scanRect, Radius.circular(borderRadius)));

    final maskPath = Path.combine(PathOperation.difference, backgroundPath, windowPath);
    canvas.drawPath(maskPath, backgroundPaint);

    // 2. Corner Framing Brackets
    final cornerPaint = Paint()
      ..color = reticleColor
      ..strokeWidth = cornerWidth
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    final left = scanRect.left;
    final top = scanRect.top;
    final right = scanRect.right;
    final bottom = scanRect.bottom;

    // Top-Left
    canvas.drawPath(
      Path()
        ..moveTo(left, top + cornerLength)
        ..lineTo(left, top + borderRadius)
        ..arcToPoint(Offset(left + borderRadius, top), radius: Radius.circular(borderRadius))
        ..lineTo(left + cornerLength, top),
      cornerPaint,
    );

    // Top-Right
    canvas.drawPath(
      Path()
        ..moveTo(right - cornerLength, top)
        ..lineTo(right - borderRadius, top)
        ..arcToPoint(Offset(right, top + borderRadius), radius: Radius.circular(borderRadius))
        ..lineTo(right, top + cornerLength),
      cornerPaint,
    );

    // Bottom-Left
    canvas.drawPath(
      Path()
        ..moveTo(left, bottom - cornerLength)
        ..lineTo(left, bottom - borderRadius)
        ..arcToPoint(Offset(left + borderRadius, bottom), radius: Radius.circular(borderRadius))
        ..lineTo(left + cornerLength, bottom),
      cornerPaint,
    );

    // Bottom-Right
    canvas.drawPath(
      Path()
        ..moveTo(right - cornerLength, bottom)
        ..lineTo(right - borderRadius, bottom)
        ..arcToPoint(Offset(right, bottom - borderRadius), radius: Radius.circular(borderRadius))
        ..lineTo(right, bottom - cornerLength),
      cornerPaint,
    );

    // 3. Subtle framing border
    final borderPaint = Paint()
      ..color = reticleColor.withValues(alpha: 0.25)
      ..strokeWidth = 1.0
      ..style = PaintingStyle.stroke;
    canvas.drawRRect(RRect.fromRectAndRadius(scanRect, Radius.circular(borderRadius)), borderPaint);

    // 4. Scanning Laser Line
    final laserY = scanRect.top + (scanRect.height * laserPosition);
    final laserPaint = Paint()
      ..shader = LinearGradient(
        colors: [
          reticleColor.withValues(alpha: 0.0),
          reticleColor.withValues(alpha: 0.85),
          AppColors.textWhite,
          reticleColor.withValues(alpha: 0.85),
          reticleColor.withValues(alpha: 0.0),
        ],
        stops: const [0.0, 0.25, 0.5, 0.75, 1.0],
      ).createShader(Rect.fromLTWH(scanRect.left, laserY - 1, scanRect.width, 2))
      ..strokeWidth = 2.5
      ..style = PaintingStyle.stroke;

    canvas.drawLine(
      Offset(scanRect.left + 8, laserY),
      Offset(scanRect.right - 8, laserY),
      laserPaint,
    );
  }

  @override
  bool shouldRepaint(covariant _ReticlePainter oldDelegate) {
    return oldDelegate.laserPosition != laserPosition;
  }
}
