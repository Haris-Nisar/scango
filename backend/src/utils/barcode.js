/**
 * Barcode validation helpers.
 *
 * EAN-13 is the primary product barcode format: 13 digits whose last digit is
 * the GS1 check digit (weights 1,3,1,3,... over the first 12 digits).
 *
 * Legacy exception: every product in scripts/seedProducts.js (and the test
 * fixtures built from it) uses a 13-digit code whose last digit is NOT a valid
 * EAN-13 check digit. Lookups therefore still accept any 13-digit code so those
 * products keep working; new products must carry a valid EAN-13.
 */
function isValidEan13(code) {
  const value = String(code ?? '').trim();
  if (!/^\d{13}$/.test(value)) return false;
  const digits = value.split('').map(Number);
  const sum = digits.slice(0, 12).reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === digits[12];
}

/** Format accepted for scanning/lookup: valid EAN-13 or a legacy 13-digit store code. */
function isLookupBarcode(code) {
  return /^\d{13}$/.test(String(code ?? '').trim());
}

module.exports = { isValidEan13, isLookupBarcode };
