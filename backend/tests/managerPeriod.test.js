process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const { db } = require('../src/config/firebase');
const managerService = require('../src/services/manager.service');

(async () => {
  let passed = 0, failed = 0;
  const check = (c, m) => { if (c) { console.log(`  ✅ PASS: ${m}`); passed++; } else { console.error(`  ❌ FAIL: ${m}`); failed++; } };
  const day = 24 * 3600 * 1000;
  const mk = (id, ageDays, amount) => db.collection('shopping_sessions').doc(id).set({
    session_id: id, status: 'EXIT_CLEARED', payment_method: 'CASH', total_amount: amount, items: [],
    paid_at: new Date(Date.now() - ageDays * day).toISOString(), updated_at: new Date(Date.now() - ageDays * day).toISOString(),
    start_time: new Date(Date.now() - ageDays * day).toISOString(),
  });
  await mk('P-TODAY', 0, 100);
  await mk('P-3D', 3, 200);
  await mk('P-10D', 10, 400);
  await db.collection('shopping_sessions').doc('P-ACTIVE').set({ session_id: 'P-ACTIVE', status: 'ACTIVE', total_amount: 50, items: [], updated_at: new Date().toISOString() });
  await db.collection('shopping_sessions').doc('P-PAID').set({ session_id: 'P-PAID', status: 'PAID', payment_method: 'CASH', total_amount: 70, items: [], paid_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  await db.collection('shopping_sessions').doc('P-ABAN').set({ session_id: 'P-ABAN', status: 'ABANDONED', total_amount: 0, items: [], updated_at: new Date().toISOString() });
  await db.collection('shopping_sessions').doc('P-CANC').set({ session_id: 'P-CANC', status: 'CANCELLED', total_amount: 0, items: [], updated_at: new Date().toISOString() });
  await db.collection('audit_logs').doc('AUD-TEST-1').set({
    log_id: 'AUD-TEST-1', event_type: 'SECURITY_ALERT', action: 'EXIT_ATTEMPT_UNPAID_CART',
    timestamp: new Date().toISOString(), details: {},
  });

  const daily = await managerService.getMetrics({ period: 'daily', managerUid: 'a' });
  const weekly = await managerService.getMetrics({ period: 'weekly', managerUid: 'a' });
  check(daily.kpis.total_revenue_today === 170 && daily.kpis.completed_today === 2, 'daily counts only today');
  check(weekly.kpis.total_revenue_today === 370 && weekly.kpis.completed_today === 3, 'weekly counts the last 7 days, not older');
  // 09:00-21:00 are always shown; a sale outside opening hours adds its own bar so no revenue is hidden.
  const bars = daily.hourly_revenue_curve;
  const barSum = bars.reduce((sum, b) => sum + (b.revenue ?? b.amount ?? b.value ?? 0), 0);
  check(daily.chart_mode === 'hourly' && bars.length >= 13, 'daily chart has the 13 opening-hour bars (plus any out-of-hours sale)');
  check(Math.round(barSum) === Math.round(daily.kpis.total_revenue_today), 'daily chart bars add up to the day total');
  check(weekly.chart_mode === 'daily' && weekly.hourly_revenue_curve.length === 7, 'weekly chart has 7 daily bars');
  const logged = daily.recent_sessions.map(x => x.status);
  check(logged.every(x => ['EXIT_CLEARED', 'PAID', 'CANCELLED'].includes(x)) && logged.includes('PAID') && logged.includes('CANCELLED') && !logged.includes('ABANDONED'), 'activity log lists only EXIT_CLEARED, PAID and CANCELLED (no ABANDONED)');
  check(weekly.recent_sessions.every(s => s.session_id !== 'P-10D'), 'old sessions are excluded from the list');

  const localDay = (ageDays) => new Date(Date.now() - ageDays * day + 300 * 60000).toISOString().slice(0, 10);
  const past = await managerService.getMetrics({ period: 'daily', managerUid: 'a', date: localDay(3) });
  check(past.date === localDay(3) && past.kpis.total_revenue_today === 200 && past.kpis.completed_today === 1, 'a picked past day shows only that day');
  const pastWeek = await managerService.getMetrics({ period: 'weekly', managerUid: 'a', date: localDay(4) });
  check(pastWeek.kpis.total_revenue_today === 400, 'weekly ending on a picked day covers the 7 days up to it (10d old in, 3d old out)');
  const future = await managerService.getMetrics({ period: 'daily', managerUid: 'a', date: localDay(-5) });
  check(future.date === localDay(0) && future.kpis.total_revenue_today === 170, 'a future date falls back to today');

  check(daily.recent_security_alerts.some(a => a.alert_id === 'AUD-TEST-1'), 'alert is listed before resolving');
  await managerService.resolveAlert('AUD-TEST-1', { notes: 'checked', actorUid: 'a' });
  const after = await managerService.getMetrics({ period: 'daily', managerUid: 'a' });
  check(!after.recent_security_alerts.some(a => a.alert_id === 'AUD-TEST-1'), 'resolved alert disappears');
  check(after.kpis.fraud_alerts_count === daily.kpis.fraud_alerts_count - 1, 'alert count drops by one');

  check(daily.kpis.active_shoppers === 1, 'active shopper counts before payment');
  const sessions = db.collection('shopping_sessions');
  await sessions.doc('P-ACTIVE').update({status: 'CANCELLED'});
  for (const [id, fields] of Object.entries({
    stale: {status:'PENDING_PAYMENT', updated_at:new Date(Date.now() - 91*60000).toISOString()},
    missing: {}, paid: {status:'ACTIVE', payment_status:'PAID'},
    other: {status:'ACTIVE', store_id:'OTHER'}, ended: {status:'ACTIVE', end_time:new Date().toISOString()},
  })) await sessions.doc(id).set({updated_at:new Date().toISOString(), ...fields});
  const refreshed = await managerService.getMetrics({period:'daily', managerUid:'a'});
  check(refreshed.kpis.active_shoppers === 0, 'no stale, other-store, missing-status or closed sessions on a cache hit');
  await sessions.doc('P-ACTIVE').update({status: 'PENDING_PAYMENT'});
  const pending = await managerService.getMetrics({period:'daily', managerUid:'a'});
  check(pending.kpis.active_shoppers === 1 && pending.kpis.awaiting_payment === 1, 'live pending count');
  await sessions.doc('P-ACTIVE').update({status:'ACTIVE'});

  console.log(`\nmanagerPeriod: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
