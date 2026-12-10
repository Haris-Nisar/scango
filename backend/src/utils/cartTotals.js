function cartTotals(items) {
  const cents = items.reduce((sum, item) => sum + Math.round(Number(item.line_total ?? item.total_price ?? item.unit_price * item.quantity) * 100), 0);
  const subtotal = cents / 100;
  return { subtotal, tax_amount: 0, total_amount: subtotal };
}

module.exports = { cartTotals };
