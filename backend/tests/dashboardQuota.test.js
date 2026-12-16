const assert = require('node:assert/strict');
const snapshot = require('../src/utils/dashboardSnapshot');
const manager = require('../src/services/manager.service');
const controller = require('../src/controllers/manager.controller');
const { errorHandler } = require('../src/middlewares/errorHandler');
const { db, isMockMode } = require('../src/config/firebase');

async function run() {
  assert.ok(isMockMode);
  let publish, fail, subscriptions = 0, stopped = 0;
  const query = {
    onSnapshot(next, error) {
      subscriptions++;
      publish = next;
      fail = error;
      return () => stopped++;
    },
  };
  const first = snapshot('test', query);
  const second = snapshot('test', query);
  publish('initial');
  assert.deepEqual(await Promise.all([first, second]), ['initial', 'initial']);
  publish('changed');
  assert.equal(await snapshot('test', query), 'changed');
  const quota = Object.assign(new Error('quota'), { code: 8 });
  fail(quota);
  await assert.rejects(snapshot('test', query), { code: 8 });
  assert.equal(subscriptions, 1);
  assert.equal(stopped, 1);

  const original = db.collection;
  db.collection = () => ({ get: async () => { throw quota; } });
  const res = {
    set(key, value) { this[key] = value; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
  await controller.getStations({}, res, e => errorHandler(e, {}, res));
  assert.equal(res.code, 503);
  assert.equal(res['Retry-After'], '60');
  assert.equal(res.body.error.code, 'DATABASE_QUOTA');
  assert.ok(res.body.error.details.length);
  assert.ok(res.body.error.details.every(s => !('enabled' in s || 'status' in s)));
  db.collection = () => ({
    get: async () => [],
    doc: () => ({ set: async () => { throw quota; } }),
  });
  await assert.rejects(manager.toggleStation({ stationId: 'gate_01', enabled: false }), { code: 8 });
  db.collection = original;
  await db.collection('hardware_stations').doc('gate_01').set({ enabled: false });
  assert.equal((await manager.getStations()).find(s => s.id === 'gate_01').enabled, false);
  console.log('Dashboard listener reuse, quota handling and station recovery passed');
}

run().catch(error => { console.error(error); process.exitCode = 1; });
