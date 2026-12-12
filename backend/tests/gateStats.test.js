const http = require('http');
const app = require('../src/app');
const { db, auth } = require('../src/config/firebase');
const { SESSION_STATUS } = require('../src/constants/sessionStatus');
const gateService = require('../src/services/gate.service');

async function run() {
  let passed = 0;
  let failed = 0;
  const assert = (cond, msg) => {
    if (cond) { console.log(`  ✅ PASS: ${msg}`); passed++; } else { console.error(`  ❌ FAIL: ${msg}`); failed++; }
  };
  const stamp = Date.now();
  const store = `store_stats_${stamp}`;
  const iso = (msAgo) => new Date(stamp - msAgo).toISOString();
  const put = (id, data) => db.collection('shopping_sessions').doc(id).set({ session_id: id, store_id: store, start_time: iso(600000), ...data });

  // Fixed "now": 12:00 PKT (07:00Z) so today's window is unambiguous.
  const now = new Date('2026-12-12T07:00:00.000Z');
  const at = (h, m = 0, s = 0) => new Date(Date.UTC(2026, 11, 12, h, m, s)).toISOString();

  await put(`A1-${stamp}`, { status: SESSION_STATUS.ACTIVE });
  await put(`A2-${stamp}`, { status: SESSION_STATUS.ACTIVE });
  await put(`P1-${stamp}`, { status: SESSION_STATUS.PENDING_PAYMENT });
  await put(`C1-${stamp}`, { status: SESSION_STATUS.EXIT_CLEARED, paid_at: at(5, 0, 0), cleared_at: at(5, 1, 0) });  // 60 s
  await put(`C2-${stamp}`, { status: SESSION_STATUS.EXIT_CLEARED, paid_at: at(6, 0, 0), cleared_at: at(6, 2, 0) });  // 120 s
  // 19:30Z on 11 Dec = 00:30 PKT on 12 Dec -> today; 18:30Z = 23:30 PKT on 11 Dec -> yesterday
  await put(`C3-${stamp}`, { status: SESSION_STATUS.EXIT_CLEARED, paid_at: '2026-12-11T19:29:00.000Z', cleared_at: '2026-12-11T19:30:00.000Z' }); // 60 s
  await put(`Y1-${stamp}`, { status: SESSION_STATUS.EXIT_CLEARED, paid_at: '2026-12-11T18:00:00.000Z', cleared_at: '2026-12-11T18:30:00.000Z' });
  await db.collection('shopping_sessions').doc(`O1-${stamp}`).set({ session_id: `O1-${stamp}`, store_id: 'other_store', status: SESSION_STATUS.ACTIVE });
  // More than 50 old sessions so a "latest 50" computation would miss today's figures
  for (let i = 0; i < 55; i++) await put(`OLD${i}-${stamp}`, { status: SESSION_STATUS.CANCELLED, start_time: iso(1000 * i) });

  console.log('\n--- todayStats over all of today\'s sessions ---');
  const stats = await gateService.todayStats({ storeId: store, now });
  assert(stats.active_count === 2, `active_count = 2 (got ${stats.active_count})`);
  assert(stats.unpaid_count === 1, `unpaid_count = 1 (got ${stats.unpaid_count})`);
  assert(stats.completed_today === 3, `completed_today = 3, excludes yesterday (got ${stats.completed_today})`);
  assert(stats.avg_exit_seconds === 80, `avg_exit_seconds = (60+120+60)/3 = 80 (got ${stats.avg_exit_seconds})`);
  assert(stats.day_start === '2026-12-11T19:00:00.000Z', 'Day starts at PKT midnight');

  const empty = await gateService.todayStats({ storeId: `none_${stamp}`, now });
  assert(empty.active_count === 0 && empty.completed_today === 0 && empty.avg_exit_seconds === null, 'Empty store gives zero counts and null average');

  console.log('\n--- GET /api/v1/gate/stats ---');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const get = (path, token) => new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port: server.address().port, path: `/api/v1${path}`,
      headers: token ? { Authorization: `Bearer ${token}` } : {} }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    }).on('error', reject);
  });
  try {
    const guard = await auth.createUser({ email: `stats_guard_${stamp}@scango.pk` });
    await auth.setCustomUserClaims(guard.uid, { role: 'GATE_GUARD' });
    const customer = await auth.createUser({ email: `stats_cust_${stamp}@scango.pk` });
    await auth.setCustomUserClaims(customer.uid, { role: 'CUSTOMER' });

    assert((await get('/gate/stats')).status === 401, 'Unauthenticated request rejected');
    assert((await get('/gate/stats', customer.uid)).status === 403, 'Customer role rejected');
    const res = await get(`/gate/stats?store_id=${store}`, guard.uid);
    assert(res.status === 200 && res.body.data.store_id === store, 'Guard gets stats for the requested store');
    assert(res.body.data.active_count === 2 && res.body.data.unpaid_count === 1, 'Live counts returned over HTTP');
  } finally {
    server.close();
  }

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => { console.error('Test execution fatal error:', err); process.exit(1); });
