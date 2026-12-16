const cache = require('../utils/readCache');
const { db } = require('../config/firebase');

const rates = () => db.collection('tax_rates');

function invalid(message) {
  return Object.assign(new Error(message), { statusCode: 400, code: 'INVALID_TAX' });
}

function validateRate(rate) {
  if (!Number.isFinite(rate) || rate < 0 || rate > 1 ||
      Math.abs(rate * 10000 - Math.round(rate * 10000)) > 0.000001) {
    throw invalid('Enter a tax percentage between 0 and 100 with up to two decimal places.');
  }
  return rate;
}

async function getRate(id) {
  if (typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id)) throw invalid('Invalid tax rate ID.');
  const doc = await rates().doc(id).get();
  if (!doc.exists) throw invalid('Selected tax rate no longer exists.');
  return doc.data();
}

async function saveRate(id, { name, rate, enabled }) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 ||
      typeof enabled !== 'boolean') throw invalid('A tax name and enabled status are required.');
  const fields = { name: name.trim(), rate: validateRate(rate), enabled };
  if (id) await getRate(id);
  const ref = id ? rates().doc(id) : rates().doc();
  await ref.set(fields);
  cache.invalidate('taxes', 'products');
  return { id: ref.id, ...fields };
}

function browseRate(id) {
  return cache.read('taxes', () => getRate(id), 'rate:' + id);
}

function listRates() {
  return cache.read('taxes', fetchRates);
}

async function fetchRates() {
  const result = await rates().get();
  return result.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = { browseRate, getRate, listRates, saveRate, validateRate };
