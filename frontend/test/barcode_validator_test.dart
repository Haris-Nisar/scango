import 'package:flutter_test/flutter_test.dart';
import 'package:scango/core/utils/barcode_validator.dart';

void main() {
  group('BarcodeValidator', () {
    test('accepts a 13-digit code with a valid EAN-13 check digit', () {
      expect(BarcodeValidator.isValidEan13('8964009999999'), isTrue);
      expect(BarcodeValidator.isValidEan13('4006381333931'), isTrue);
    });

    test('rejects a wrong check digit, wrong length or non-digits', () {
      expect(BarcodeValidator.isValidEan13('8964009999998'), isFalse);
      expect(BarcodeValidator.isValidEan13('12345678'), isFalse);
      expect(BarcodeValidator.isValidEan13('89640099999990'), isFalse);
      expect(BarcodeValidator.isValidEan13('89640099999a9'), isFalse);
    });

    test('lookup accepts 13-digit legacy store codes but not 8, 12 or 14 digits', () {
      expect(BarcodeValidator.isLookupBarcode('8964000101114'), isTrue);
      expect(BarcodeValidator.isLookupBarcode('12345678'), isFalse);
      expect(BarcodeValidator.isLookupBarcode('123456789012'), isFalse);
      expect(BarcodeValidator.isLookupBarcode('12345678901234'), isFalse);
    });
  });
}
