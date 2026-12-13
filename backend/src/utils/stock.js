const { db } = require('../config/firebase');

/**
 * Stock decrement for completed sales, done inside the settling Firestore transaction.
 *
 * Firestore transactions need every read before the first write, so this is split:
 * readStockDecrements() reads the product docs (call it with the other reads), and
 * applyStockDecrements() writes the new quantities (call it with the other writes).
 * Products are keyed by barcode; stock never goes below zero, and products that do
 * not exist or have no numeric stock_quantity are left untouched.
 */
async function readStockDecrements(tx, items = []) {
  const quantities = new Map();
  for (const item of items) {
    const barcode = String(item?.barcode ?? item?.product_id ?? '').trim();
    const qty = Math.floor(Number(item?.quantity) || 0);
    if (!barcode || qty <= 0) continue;
    quantities.set(barcode, (quantities.get(barcode) || 0) + qty);
  }
  const plan = [];
  for (const [barcode, qty] of quantities) {
    const ref = db.collection('products').doc(barcode);
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() : null;
    const raw = data ? (data.stock_quantity ?? data.stockQty) : undefined;
    const current = raw === undefined || raw === null || raw === '' ? NaN : Number(raw);
    if (!Number.isFinite(current)) continue;
    plan.push({ ref, barcode, sold: qty, stock_quantity: Math.max(0, current - qty) });
  }
  return plan;
}

function applyStockDecrements(tx, plan, nowIso = new Date().toISOString()) {
  for (const entry of plan) {
    tx.update(entry.ref, { stock_quantity: entry.stock_quantity, updated_at: nowIso });
  }
}

module.exports = { readStockDecrements, applyStockDecrements };
