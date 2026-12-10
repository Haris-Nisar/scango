// BR-06: catalogue prices are gross. Round the included tax once per line.
function cartTotals(items) {
  let grossCents = 0;
  let taxCents = 0;
  for (const item of items) {
    const gross = Math.round(100 * (item.line_total ?? item.total_price ?? item.unit_price * item.quantity));
    const rateBps = Math.round((item.tax_rate ?? 0) * 10000);
    grossCents += gross;
    taxCents += Math.round(gross * rateBps / (10000 + rateBps));
  }
  return {
    subtotal: (grossCents - taxCents) / 100,
    tax_amount: taxCents / 100,
    total_amount: grossCents / 100,
  };
}

module.exports = { cartTotals };
