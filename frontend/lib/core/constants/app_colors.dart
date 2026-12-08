import 'package:material_ui/material_ui.dart';

/// Standard Design System Color Palette for Scan&Go
/// Reference: docs/FRONTEND_SPEC.md Section 5
class AppColors {
  // Brand Primary & Secondary
  static const Color primaryNavy = Color(0xFF1B365D);
  static const Color secondaryNavy = Color(0xFF2A5298);
  static const Color primaryDark = Color(0xFF10233F);

  // Surfaces & Backgrounds
  static const Color background = Color(0xFFF8F9FA);
  static const Color cardWhite = Color(0xFFFFFFFF);
  static const Color surfaceLight = Color(0xFFF1F5F9);

  // Text Hierarchy
  static const Color textPrimary = Color(0xFF0F172A);
  static const Color textSecondary = Color(0xFF64748B);
  static const Color textMuted = Color(0xFF94A3B8);
  static const Color textWhite = Color(0xFFFFFFFF);

  // Semantic Status Colors
  static const Color successGreen = Color(0xFF2E7D32);
  static const Color successLight = Color(0xFFE8F5E9);
  
  static const Color alertRed = Color(0xFFD32F2F);
  static const Color alertLight = Color(0xFFFFEBEE);

  static const Color warningAmber = Color(0xFFFFA000);
  static const Color warningLight = Color(0xFFFFF8E1);

  static const Color streamingGreen = Color(0xFF00E676);

  // Semantic Aliases
  static const Color success = successGreen;
  static const Color error = alertRed;
  static const Color warning = warningAmber;
  static const Color backgroundWhite = Color(0xFFFFFFFF);
  static const Color iconColor = textSecondary;
  static const Color textTertiary = textMuted;

  // Borders & Dividers
  static const Color border = Color(0xFFCBD5E1);
  static const Color borderLight = Color(0xFFE2E8F0);
}
