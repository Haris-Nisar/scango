import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';

/// Reusable Custom Touch-Optimized Numeric Keypad
/// Reference: docs/FRONTEND_SPEC.md Section 8.3 & Screen CUST-09
class NumericKeypad extends StatelessWidget {
  final ValueChanged<String> onDigitPressed;
  final VoidCallback onBackspacePressed;
  final VoidCallback onClearPressed;

  const NumericKeypad({
    super.key,
    required this.onDigitPressed,
    required this.onBackspacePressed,
    required this.onClearPressed,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _buildRow(['1', '2', '3']),
        const SizedBox(height: AppDimensions.space8),
        _buildRow(['4', '5', '6']),
        const SizedBox(height: AppDimensions.space8),
        _buildRow(['7', '8', '9']),
        const SizedBox(height: AppDimensions.space8),
        _buildBottomRow(),
      ],
    );
  }

  Widget _buildRow(List<String> digits) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: digits.map((digit) => _buildKey(digit)).toList(),
    );
  }

  Widget _buildBottomRow() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: [
        // Clear Key 'C'
        _buildActionKey(
          label: 'C',
          tooltip: 'Clear All Digits',
          onTap: () {
            HapticFeedback.lightImpact();
            onClearPressed();
          },
          textColor: AppColors.alertRed,
        ),

        // '0' Digit
        _buildKey('0'),

        // Backspace Key '⌫'
        _buildActionKey(
          icon: Icons.backspace_outlined,
          tooltip: 'Backspace',
          onTap: () {
            HapticFeedback.lightImpact();
            onBackspacePressed();
          },
          textColor: AppColors.textPrimary,
        ),
      ],
    );
  }

  Widget _buildKey(String digit) {
    return Expanded(
      child: Container(
        height: 56.0,
        margin: const EdgeInsets.symmetric(horizontal: 4.0),
        child: Material(
          color: AppColors.surfaceLight,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            side: const BorderSide(color: AppColors.borderLight, width: 1),
          ),
          child: InkWell(
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            onTap: () {
              HapticFeedback.lightImpact();
              onDigitPressed(digit);
            },
            child: Center(
              child: Text(
                digit,
                style: const TextStyle(
                  fontSize: 22.0,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildActionKey({
    String? label,
    IconData? icon,
    required String tooltip,
    required VoidCallback onTap,
    required Color textColor,
  }) {
    return Expanded(
      child: Container(
        height: 56.0,
        margin: const EdgeInsets.symmetric(horizontal: 4.0),
        child: Material(
          color: AppColors.surfaceLight.withValues(alpha: 0.6),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            side: const BorderSide(color: AppColors.borderLight, width: 1),
          ),
          child: InkWell(
            borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
            onTap: onTap,
            child: Center(
              child: label != null
                  ? Text(
                      label,
                      style: TextStyle(
                        fontSize: 20.0,
                        fontWeight: FontWeight.bold,
                        color: textColor,
                      ),
                    )
                  : Icon(
                      icon,
                      size: 22.0,
                      color: textColor,
                    ),
            ),
          ),
        ),
      ),
    );
  }
}
