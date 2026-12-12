/// Barcode validation helpers.
///
/// EAN-13 (13 digits, last digit is the GS1 check digit) is the primary format.
/// The seeded store catalogue uses 13-digit codes whose last digit is not a
/// valid EAN-13 check digit, so lookups still accept any 13-digit code.
class BarcodeValidator {
  BarcodeValidator._();

  static final RegExp _thirteenDigits = RegExp(r'^[0-9]{13}$');

  /// True for a 13-digit code with a correct EAN-13 check digit.
  static bool isValidEan13(String code) {
    final value = code.trim();
    if (!_thirteenDigits.hasMatch(value)) return false;
    var sum = 0;
    for (var i = 0; i < 12; i++) {
      final digit = value.codeUnitAt(i) - 48;
      sum += i.isEven ? digit : digit * 3;
    }
    return (10 - sum % 10) % 10 == value.codeUnitAt(12) - 48;
  }

  /// Format accepted for lookup: valid EAN-13 or a legacy 13-digit store code.
  static bool isLookupBarcode(String code) => _thirteenDigits.hasMatch(code.trim());
}
