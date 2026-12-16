const { AsyncLocalStorage } = require('node:async_hooks');
const instance = require('node:crypto').randomUUID();
const context = new AsyncLocalStorage();
const targets = { mobile: 8000, gate: 5000, cashier: 4000, manager: 3000, products: 3000, other: 2000 };
const limits = { reads: 50000, writes: 20000 };
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
});

function dayStart(now) {
  const day = dayFormat.format(new Date(now));
  const midnight = Date.parse(day + 'T00:00:00Z');
  // Pacific midnight is 07:00 UTC in summer and 08:00 UTC in winter.
  const summer = midnight + 7 * 3600000;
  return dayFormat.format(new Date(summer)) === day ? summer : summer + 3600000;
}

let state;
function current() {
  const now = Date.now();
  const day = dayFormat.format(now);
  if (!state || state.day !== day) {
    state = { day, start: dayStart(now), since: now, reads: 0, writes: 0,
      modules: Object.fromEntries(Object.keys(targets).map(k => [k, 0])) };
  }
  return state;
}

function moduleFor(path) {
  const name = path.split('/')[1];
  if (['sessions', 'checkout', 'payments', 'receipts'].includes(name)) return 'mobile';
  if (['products', 'tax-rates'].includes(name)) return 'products';
  return ['manager','cashier','gate'].includes(name) ? name : 'other';
}
function count(reads, writes = 0, module = context.getStore() || 'other') {
  const s = current();
  s.reads += reads;
  s.writes += writes;
  s.modules[module] += reads;
}

function report() {
  const s = current();
  const reads = s.reads + (s.base?.reads || 0);
  const writes = s.writes + (s.base?.writes || 0);
  const modules = Object.fromEntries(Object.keys(targets).map(k => [k, s.modules[k] + (s.base?.modules[k] || 0)]));
  const totals = s.cloud || { reads, writes };
  const fraction = Math.max(totals.reads / limits.reads, totals.writes / limits.writes,
    reads / limits.reads, writes / limits.writes);
  const tier = s.exhaustedUntil > Date.now() ? 'exhausted' : fraction >= .9 ? 'critical'
    : fraction >= .8 ? 'restricted' : fraction >= .6 ? 'reduced' : 'normal';
  return { day: s.day, since: s.base?.since || s.since, limits, targets, modules,
    reads: totals.reads, writes: totals.writes, tier, cloudAt: s.cloudAt || null,
    checkpoint: s.saveFailed ? 'failed' : s.base ? 'saved' : 'pending',
    source: s.cloud ? 'monitoring' : 'backend', monitoringError: s.monitoringError || null,
    target: Object.values(targets).reduce((a,b) => a+b,0) };
}

async function metric(project, token, start, end, operation) {
  const url = new URL('https://monitoring.googleapis.com/v3/projects/' + encodeURIComponent(project) + '/timeSeries');
  url.searchParams.set('filter', 'metric.type="firestore.googleapis.com/document/' + operation + '_count"');
  url.searchParams.set('interval.startTime', new Date(start).toISOString());
  url.searchParams.set('interval.endTime', new Date(end).toISOString());
  let sum = 0;
  let points = 0;
  do {
    const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(/billing to be enabled/i.test(body) ? 'billing' : String(response.status));
    }
    const data = await response.json();
    if (data.executionErrors?.length) throw new Error('partial');
    for (const series of data.timeSeries || []) {
      for (const point of series.points) {
        sum += Number(point.value.int64Value);
        points++;
      }
    }
    if (!data.nextPageToken) break;
    url.searchParams.set('pageToken', data.nextPageToken);
  } while (true);
  return points && Number.isFinite(sum) ? sum : null;
}

// Never use the Firestore quota to monitor Firestore itself.
async function refresh() {
  const s = current();
  if (s.pending) return s.pending;
  if (process.env.NODE_ENV === 'test' || Date.now() < s.next) return;
  s.next = Date.now() + 300000;
  s.pending = (async () => {
    try {
      const { admin, db } = require('../config/firebase');
      const { access_token } = await admin.app().options.credential.getAccessToken();
      const at = Date.now();
      const [reads, writes] = await Promise.all(['read','write'].map(op =>
        metric(db.projectId, access_token, s.start, at, op)));
      if (reads === null || writes === null) throw new Error('incomplete');
      s.cloud = { reads, writes };
      s.cloudAt = at;
      s.monitoringError = null;
    } catch (error) {
      s.monitoringError = error.message === 'billing' ? 'billing' :
        error.message === '403' ? 'permission' : 'unavailable';
      if (s.monitoringError === 'billing') s.next = Date.now() + 3600000;
      s.cloud = s.cloudAt = null;
    } finally {
      s.pending = null;
    }
  })();
  return s.pending;
}

// One checkpoint per active five-minute interval. Store absolute counters
// per process so repeated writes cannot double count. No customer data.
async function checkpoint(s, db) {
  const ref = db.collection('usage_daily').doc(s.day);
  if (!s.base) {
    const saved = (await ref.get()).data() || {};
    const base = { reads: 0, writes: 0, modules: {}, since: s.since };
    for (const [id, record] of Object.entries(saved)) {
      if (id === instance) continue;
      base.since = Math.min(base.since, record.since);
      base.reads += record.reads;
      base.writes += record.writes;
      for (const k of Object.keys(targets)) base.modules[k] = (base.modules[k] || 0) + record.modules[k];
    }
    s.base = base;
    s.reads++;
    s.modules.other++;
  }
  if (s.lastReads === s.reads && s.lastWrites === s.writes) return;
  const record = { reads: s.reads, writes: s.writes + 1, since: s.since, modules: { ...s.modules } };
  await ref.set({ [instance]: record }, { merge: true });
  s.saveFailed = false;
  s.writes++;
  s.lastReads = record.reads;
  s.lastWrites = record.writes;
}

function persist() {
  const s = current();
  if (process.env.NODE_ENV === 'test' || s.saving || Date.now() < s.saveAfter) return;
  s.saveAfter = Date.now() + 300000;
  const { admin, isMockMode } = require('../config/firebase');
  if (isMockMode) return;
  s.saving = context.run('other', () => checkpoint(s, admin.firestore()))
    .catch(error => {
      if (error.code === 8) s.exhaustedUntil = Date.now() + 300000;
      s.saveFailed = true;
    }).finally(() => { s.saving = null; });
}

function middleware(req, res, next) {
  const module = moduleFor(req.path);
  if (req.path !== '/health') { void refresh(); persist(); }
  const { tier } = report();
  res.set('X-Usage-Tier', tier);
  const lowPriority = /^\/(manager\/(metrics|audit-logs|security-alerts)|gate\/stats)(\/|$)/.test(req.path);
  const history = req.path === '/gate/sessions';
  const paused = (['restricted','critical','exhausted'].includes(tier) && lowPriority) ||
    (['critical','exhausted'].includes(tier) && history);
  if (req.method === 'GET' && paused) {
    return res.status(503).json({ success: false, error: {
      code: 'USAGE_GUARD', message: 'Reporting paused to reserve database capacity for purchases and exits.',
    } });
  }
  context.run(module, next);
}
module.exports = { checkpoint, count, report, refresh, middleware, dayStart, moduleFor, context,
  exhausted() { current().exhaustedUntil = Date.now() + 300000; } };
