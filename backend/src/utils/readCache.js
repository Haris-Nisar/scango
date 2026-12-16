const { randomUUID } = require('node:crypto');

const entries = new Map();
const minutes = { products: 30, categories: 60, taxes: 30, staff: 15, stations: 15, analytics: 5, recent: 5 };
let revision = randomUUID();

// Coalesce misses. A pending load cannot repopulate a key after invalidation.
function read(group, load, scope = '') {
  const key = group + ':' + scope;
  const hit = entries.get(key);
  if (hit && hit.until > Date.now()) return hit.promise;
  if (!minutes[group]) throw new Error('Unknown cache group');
  if (entries.size >= 128) entries.delete(entries.keys().next().value);
  const entry = { until: Date.now() + minutes[group] * 60000 };
  entry.promise = Promise.resolve().then(load).then(value => {
    entry.value = value;
    return value;
  }).catch(error => {
    if (entries.get(key) === entry) entries.delete(key);
    throw error;
  });
  entries.set(key, entry);
  return entry.promise;
}

function invalidate(...groups) {
  if (groups.some(g => ['products', 'categories', 'taxes'].includes(g))) revision = randomUUID();
  for (const key of entries.keys()) {
    if (groups.includes(key.split(':')[0])) entries.delete(key);
  }
}

// Apply the committed quantities without rereading the whole catalogue per sale.
// If a catalogue load is in flight, the next request must see a fresh snapshot.
function settled(plan) {
  invalidate('recent');
  if (!plan?.length) return;
  const hit = entries.get('products:');
  if (!hit?.value) return invalidate('products');
  const quantities = new Map(plan.map(item => [item.barcode, item.stock_quantity]));
  const items = hit.value.map(p => quantities.has(p.barcode)
    ? { ...p, stock_quantity: Math.min(p.stock_quantity ?? Infinity, quantities.get(p.barcode)) } : p);
  revision = randomUUID();
  entries.set('products:', { until: hit.until, value: items, promise: Promise.resolve(items) });
}

module.exports = { settled, read, invalidate, minutes, get revision() { return revision; } };
