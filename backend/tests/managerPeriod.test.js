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
  await db.collection('audit_logs').doc('AUD-TEST-1').set({
    log_id: 'AUD-TEST-1', event_type: 'SECURITY_ALERT', action: 'EXIT_ATTEMPT_UNPAID_CART',
    timestamp: new Date().toISOString(), details: {},
  });

  const daily = await managerService.getMetrics({ period: 'daily', managerUid: 'a' });
  const weekly = await managerService.getMetrics({ period: 'weekly', managerUid: 'a' });
  check(daily.kpis.total_revenue_today === 100 && daily.kpis.completed_today === 1, 'daily counts only today');
  check(weekly.kpis.total_revenue_today === 300 && weekly.kpis.completed_today === 2, 'weekly counts the last 7 days, not older');
  check(daily.chart_mode === 'hourly' && daily.hourly_revenue_curve.length === 13, 'daily chart has 13 hourly bars');
  check(weekly.chart_mode === 'daily' && weekly.hourly_revenue_curve.length === 7, 'weekly chart has 7 daily bars');
  check(weekly.recent_sessions.every(s => s.session_id !== 'P-10D'), 'old sessions are excluded from the list');

  check(daily.recent_security_alerts.some(a => a.alert_id === 'AUD-TEST-1'), 'alert is listed before resolving');
  await managerService.resolveAlert('AUD-TEST-1', { notes: 'checked', actorUid: 'a' });
  const after = await managerService.getMetrics({ period: 'daily', managerUid: 'a' });
  check(!after.recent_security_alerts.some(a => a.alert_id === 'AUD-TEST-1'), 'resolved alert disappears');
  check(after.kpis.fraud_alerts_count === daily.kpis.fraud_alerts_count - 1, 'alert count drops by one');

  console.log(`\nmanagerPeriod: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
