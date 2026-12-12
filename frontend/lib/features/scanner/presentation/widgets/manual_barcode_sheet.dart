import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';
import 'numeric_keypad.dart';
import '../../../../core/utils/barcode_validator.dart';

/// Screen CUST-09: Manual Barcode Entry Bottom Sheet (UI/Mobile/Scan manually.png)
/// Fallback entry modal with custom numeric keypad for damaged/scratched retail barcodes.
class ManualBarcodeSheet extends StatefulWidget {
  final ValueChanged<String> onBarcodeSubmitted;
  final String initialValue;

  const ManualBarcodeSheet({
    super.key,
    required this.onBarcodeSubmitted,
    this.initialValue = '',
  });

  @override
  State<ManualBarcodeSheet> createState() => _ManualBarcodeSheetState();
}

class _ManualBarcodeSheetState extends State<ManualBarcodeSheet> {
  late String _barcode;
  static const int _maxBarcodeLength = 13;

  @override
  void initState() {
    super.initState();
    _barcode = widget.initialValue;
  }

  void _onDigitPressed(String digit) {
    if (_barcode.length < _maxBarcodeLength) {
      setState(() {
        _barcode += digit;
      });
    }
  }

  void _onBackspacePressed() {
    if (_barcode.isNotEmpty) {
      setState(() {
        _barcode = _barcode.substring(0, _barcode.length - 1);
      });
    }
  }

  void _onClearPressed() {
    if (_barcode.isNotEmpty) {
      setState(() {
        _barcode = '';
      });
    }
  }

  void _handleSubmit() {
    final clean = _barcode.trim();
    if (BarcodeValidator.isLookupBarcode(clean)) {
      widget.onBarcodeSubmitted(clean);
    }
  }

  bool get _isValidLength => BarcodeValidator.isValidEan13(_barcode);
  bool get _canSubmit => BarcodeValidator.isLookupBarcode(_barcode);

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.cardWhite,
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppDimensions.radiusLarge),
        ),
      ),
      padding: const EdgeInsets.fromLTRB(
        AppDimensions.paddingMedium,
        AppDimensions.space12,
        AppDimensions.paddingMedium,
        AppDimensions.space20,
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Top Handle
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: AppDimensions.space12),
                decoration: BoxDecoration(
                  color: AppColors.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),

            // Header Row
            Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: AppColors.primaryNavy.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.qr_code_2_rounded,
                    color: AppColors.primaryNavy,
                    size: 20,
                  ),
                ),
                const SizedBox(width: AppDimensions.space12),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Enter Barcode Manually',
                        style: TextStyle(
                          fontSize: 17.0,
                          fontWeight: FontWeight.bold,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      Text(
                        'Type the numbers beneath product barcode',
                        style: TextStyle(
                          fontSize: 12.5,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.close_rounded, color: AppColors.textSecondary),
                  tooltip: 'Dismiss Keypad',
                  onPressed: () => Navigator.of(context).pop(),
                ),
              ],
            ),

            const SizedBox(height: AppDimensions.space16),

            // Barcode Display Box
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: AppDimensions.paddingMedium,
                vertical: AppDimensions.space12,
              ),
              decoration: BoxDecoration(
                color: AppColors.surfaceLight,
                borderRadius: BorderRadius.circular(AppDimensions.radiusMedium),
                border: Border.all(
                  color: _isValidLength
                      ? AppColors.successGreen
                      : _barcode.isNotEmpty
                          ? AppColors.primaryNavy
                          : AppColors.border,
                  width: _barcode.isNotEmpty ? 1.5 : 1.0,
                ),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.view_column_rounded,
                    color: AppColors.textSecondary,
                    size: 24,
                  ),
                  const SizedBox(width: AppDimensions.space12),
                  Expanded(
                    child: Text(
                      _barcode.isEmpty ? 'e.g. 8964000101114' : _barcode,
                      style: TextStyle(
                        fontSize: 20.0,
                        fontWeight: FontWeight.bold,
                        letterSpacing: _barcode.isEmpty ? 0.5 : 2.0,
                        color: _barcode.isEmpty
                            ? AppColors.textMuted
                            : AppColors.textPrimary,
                      ),
                    ),
                  ),
                  if (_barcode.isNotEmpty)
                    GestureDetector(
                      onTap: _onClearPressed,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          color: AppColors.border.withValues(alpha: 0.6),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.clear_rounded,
                          size: 16,
                          color: AppColors.textPrimary,
                        ),
                      ),
                    ),
                ],
              ),
            ),

            const SizedBox(height: AppDimensions.space8),

            // Length Validation Feedback
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4.0),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    _isValidLength
                        ? '✅ Valid EAN-13 Barcode'
                        : _barcode.length == 13
                            ? '13-digit store code'
                            : _barcode.isEmpty
                                ? 'Product barcodes are 13-digit EAN-13 codes'
                                : '${_barcode.length} digits entered (13 expected)',
                    style: TextStyle(
                      fontSize: 12.0,
                      fontWeight: _isValidLength ? FontWeight.bold : FontWeight.normal,
                      color: _isValidLength
                          ? AppColors.successGreen
                          : AppColors.textSecondary,
                    ),
                  ),
                  Text(
                    '${_barcode.length}/13',
                    style: const TextStyle(
                      fontSize: 12.0,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: AppDimensions.space16),

            // Custom Touch-Optimized Numeric Keypad
            NumericKeypad(
              onDigitPressed: _onDigitPressed,
              onBackspacePressed: _onBackspacePressed,
              onClearPressed: _onClearPressed,
            ),

            const SizedBox(height: AppDimensions.space16),

            // Submit Button
            PrimaryButton(
              label: 'Submit Barcode',
              icon: const Icon(
                Icons.arrow_forward_rounded,
                color: AppColors.textWhite,
                size: 20,
              ),
              onPressed: _canSubmit ? _handleSubmit : null,
            ),
          ],
        ),
      ),
    );
  }
}
