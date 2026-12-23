import { ManagerApi, StaffAuth, StaffRoles, AuthApi } from './api.js';

// Auth Validation
const currentUser = StaffAuth.getUser();
if (!currentUser || currentUser.role !== 'ADMIN') {
  window.location.replace('/index.html');
  throw new Error('Staff sign-in required');
}

// Header elements
const adminUserName = document.getElementById('admin-user-name');
const adminLogoutBtn = document.getElementById('admin-logout-btn');
if (adminUserName && currentUser) {
  adminUserName.textContent = currentUser.name || currentUser.email || 'Store Administrator';
}
if (adminLogoutBtn) {
  adminLogoutBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    window.location.href = '/index.html';
  });
}

function showManagerSection() {
  const sections = { analytics: loadAnalytics, staff: loadStaff, stations: loadStations };
  const hash = window.location.hash.slice(1);
  const current = Object.hasOwn(sections, hash) ? hash : 'analytics';
  for (const section of Object.keys(sections)) {
    const selected = section === current;
    document.getElementById('view-' + section).classList.toggle('hidden', !selected);
    const link = document.querySelector('.manager-nav [data-section="' + section + '"]');
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  sections[current]();
}

// ----------------------------------------------------
// TAB 1: Analytics & Floor Telemetry
// ----------------------------------------------------
const mActiveShoppers = document.getElementById('m-active-shoppers');
const mCompletedSessions = document.getElementById('m-completed-sessions');
const mSettledRevenue = document.getElementById('m-settled-revenue');
const mSecurityAlerts = document.getElementById('m-security-alerts');

const hourlyBarsContainer = document.getElementById('hourly-bars-container');
const mDigitalTotal = document.getElementById('m-digital-total');
const mDigitalBar = document.getElementById('m-digital-bar');
const mDigitalTxns = document.getElementById('m-digital-txns');
const mCashTotal = document.getElementById('m-cash-total');
const mCashBar = document.getElementById('m-cash-bar');
const mCashTxns = document.getElementById('m-cash-txns');

const cashierRosterContainer = document.getElementById('cashier-roster-container');
const securityAlertsContainer = document.getElementById('security-alerts-container');
const recentSessionsBody = document.getElementById('recent-sessions-body');
const sessionCartModal = document.getElementById('session-cart-modal');
const cartModalTitle = document.getElementById('cart-modal-title');
const cartModalSubtitle = document.getElementById('cart-modal-subtitle');
const cartModalBody = document.getElementById('cart-modal-body');
const closeCartModalBtn = document.getElementById('close-cart-modal-btn');
const refreshMgrBtn = document.getElementById('refresh-mgr-btn');

if (closeCartModalBtn && sessionCartModal) {
  closeCartModalBtn.addEventListener('click', () => sessionCartModal.classList.add('hidden'));
  sessionCartModal.addEventListener('click', (e) => {
    if (e.target === sessionCartModal) sessionCartModal.classList.add('hidden');
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function formatAlertDetails(alert) {
  if (typeof alert.description === 'string' && alert.description) return alert.description;
  const d = alert.details;
  if (!d) return alert.session_id ? `Session ${alert.session_id}` : 'Security event logged';
  if (typeof d === 'string') return d;
  if (typeof d === 'object') {
    const parts = [];
    if (alert.session_id || d.session_id) parts.push(`Session: ${alert.session_id || d.session_id}`);
    if (d.reason) parts.push(d.reason);
    if (d.status) parts.push(`Status: ${d.status}`);
    if (d.transaction_id) parts.push(`Txn: ${d.transaction_id}`);
    if (d.superseded_by) parts.push(`Settled via ${d.superseded_by}`);
    return parts.length ? parts.join(' • ') : JSON.stringify(d);
  }
  return String(d);
}

function formatPkr(val) {
  return `PKR ${Number(val || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

let nextOverview = 0;
let period = 'daily';
// Show the counter, and the cashier only when we have a real name (never a raw user id or email).
function handledBy(s) {
  const name = String(s.cashier_name || '');
  const real = name && name !== '\u2014' && !name.includes('@') && !/^[A-Za-z0-9_-]{20,}$/.test(name);
  return { counter: s.counter_number || '\u2014', cashier: real ? name : '' };
}
let pickedDate = ''; // '' = today (store-local); otherwise YYYY-MM-DD
const dateInput = document.getElementById('period-date');
const todayButton = document.getElementById('period-today');
const dayLabel = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const shortPkr = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(Math.round(n));

function renderRevenueChart(points, byDay) {
  const root = hourlyBarsContainer;
  if (!root) return;
  document.getElementById('chart-title').textContent = byDay ? 'Daily revenue' : 'Hourly revenue';
  document.getElementById('chart-subtitle').textContent = byDay ? 'Revenue for each of the last 7 days' : 'Peak trading windows and volume distribution';
  document.getElementById('chart-chip').textContent = byDay ? 'Last 7 days' : 'Today';
  const total = points.reduce((s, p) => s + p.revenue, 0);
  const peak = points.reduce((best, p) => (p.revenue > (best?.revenue ?? 0) ? p : best), null);
  document.getElementById('chart-stats').innerHTML = `
    <div><dt>Total</dt><dd>${formatPkr(total)}</dd></div>
    <div><dt>Peak ${byDay ? 'day' : 'hour'}</dt><dd>${peak ? escapeHtml(peak.hour) : '\u2014'}</dd></div>
    <div><dt>Average per ${byDay ? 'day' : 'hour'}</dt><dd>${formatPkr(points.length ? total / points.length : 0)}</dd></div>`;
  if (!points.length || total === 0) {
    root.innerHTML = '<div class="rev-empty">No revenue recorded for this period yet.</div>';
    return;
  }
  const niceMax = (() => { const m = Math.max(...points.map(p => p.revenue)); const mag = 10 ** Math.floor(Math.log10(m)); return Math.ceil(m / mag) * mag; })();
  root.innerHTML = `
    <div class="rev-axis"><span>${shortPkr(niceMax)}</span><span>${shortPkr(niceMax / 2)}</span><span>0</span></div>
    <div class="rev-plot">
      <div class="rev-grid"><i></i><i></i><i></i></div>
      <div class="rev-bars">${points.map(p => {
        const pct = Math.max(p.revenue ? 3 : 0, Math.round((p.revenue / niceMax) * 100));
        return `<div class="rev-col${peak && p.hour === peak.hour ? ' peak' : ''}" title="${escapeHtml(p.hour)}: ${formatPkr(p.revenue)}">
          <span class="rev-val">${p.revenue ? shortPkr(p.revenue) : ''}</span>
          <div class="rev-bar" style="height:${pct}%"></div>
        </div>`;
      }).join('')}</div>
      <div class="rev-labels">${points.map(p => `<span>${escapeHtml(byDay ? p.hour : p.hour.replace(':00', ''))}</span>`).join('')}</div>
    </div>`;
}

function refreshPeriodText() {
  const weekly = period === 'weekly';
  const when = pickedDate ? dayLabel(pickedDate) : 'today';
  document.querySelectorAll('[data-period]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.period === period)));
  document.getElementById('period-caption').textContent = weekly
    ? (pickedDate ? `Showing the 7 days ending ${when}` : 'Showing the last 7 days')
    : `Showing ${when}`;
  document.querySelectorAll('[data-period-text]').forEach(node => {
    node.textContent = node.dataset.periodText + (weekly ? (pickedDate ? ' in this week' : ' in the last 7 days') : (pickedDate ? ' on this day' : ' today'));
  });
  todayButton.classList.toggle('hidden', !pickedDate);
}
function setPeriod(next) {
  period = next;
  refreshPeriodText();
  loadAnalytics();
}
document.querySelectorAll('[data-period]').forEach(btn => btn.addEventListener('click', () => setPeriod(btn.dataset.period)));
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
dateInput.max = localToday();
dateInput.addEventListener('change', () => {
  pickedDate = dateInput.value && dateInput.value !== localToday() ? dateInput.value : '';
  refreshPeriodText();
  loadAnalytics();
});
document.getElementById('period-cal').addEventListener('click', () => { try { dateInput.showPicker(); } catch { dateInput.focus(); } });
todayButton.addEventListener('click', () => { dateInput.value = ''; pickedDate = ''; refreshPeriodText(); loadAnalytics(); });
let overviewRequest = 0;
const activeDetail = document.getElementById('m-active-detail');
async function loadAnalytics() {
  const request = ++overviewRequest;
  nextOverview = Date.now() + 60000;
  try {
    const res = await ManagerApi.getMetrics('STORE-ISB-01', period, pickedDate);
    if (request !== overviewRequest) return;
    const data = res.data;
    document.getElementById('analytics-status').classList.add('hidden');

    // 1. Top KPIs
    if (mActiveShoppers) mActiveShoppers.textContent = data.kpis?.active_shoppers ?? data.summary?.active_shoppers ?? '\u2014';
    const active = data.kpis?.active_shoppers;
    const pending = data.kpis?.awaiting_payment;
    activeDetail.textContent = active === 0 ? 'No open sessions now' :
      Number.isInteger(pending) ? (active - pending) + ' shopping · ' + pending + ' awaiting payment' :
      'Current shopping and checkout sessions';
    if (mCompletedSessions) mCompletedSessions.textContent = data.kpis?.completed_today ?? data.summary?.completed_sessions ?? '\u2014';
    if (mSettledRevenue) mSettledRevenue.textContent = formatPkr(data.kpis?.total_revenue_today ?? data.summary?.total_revenue_settled ?? 0);
    if (mSecurityAlerts) mSecurityAlerts.textContent = data.kpis?.fraud_alerts_count ?? data.summary?.security_incidents ?? 0;

    // 2. Revenue chart (hourly for daily, per-day for weekly)
    renderRevenueChart(data.hourly_revenue_curve || [], data.chart_mode === 'daily');

    // 3. Payment Distribution
    const distribution = data.payment_distribution || {};
    const online = ['jazzcash', 'easypaisa', 'card', 'other'];
    const digital = {
      amount: online.reduce((sum, key) => sum + (distribution[key]?.amount || 0), 0),
      count: online.reduce((sum, key) => sum + (distribution[key]?.count || 0), 0),
    };
    const cash = distribution.cash || { amount: 0, count: 0 };
    const grand = (digital.amount || 0) + (cash.amount || 0) || 1;

    if (mDigitalTotal) mDigitalTotal.textContent = formatPkr(digital.amount);
    if (mDigitalTxns) mDigitalTxns.textContent = `${digital.count || 0} transactions`;
    if (mDigitalBar) mDigitalBar.style.width = `${Math.round(((digital.amount || 0) / grand) * 100)}%`;

    if (mCashTotal) mCashTotal.textContent = formatPkr(cash.amount);
    if (mCashTxns) mCashTxns.textContent = `${cash.count || 0} transactions`;
    if (mCashBar) mCashBar.style.width = `${Math.round(((cash.amount || 0) / grand) * 100)}%`;

    // 4. Cashier Performance Roster
    // One row per counter (several cashiers can share it); show the counter, not a raw user id.
    const looksLikeId = value => /^[A-Za-z0-9_-]{20,}$/.test(String(value || ''));
    const byCounter = new Map();
    for (const c of data.cashier_performance || []) {
      const counter = c.counter_number || 'Counter 01';
      const row = byCounter.get(counter) || { counter, cashiers: new Set(), count: 0, total: 0 };
      if (c.name && !looksLikeId(c.name) && !c.name.includes('@')) row.cashiers.add(c.name);
      row.count += c.transactions_count || 0;
      row.total += c.cash_collected || c.total_cash_collected || 0;
      byCounter.set(counter, row);
    }
    const cashiers = [...byCounter.values()].sort((x, y) => x.counter.localeCompare(y.counter, undefined, { numeric: true }));

    if (cashierRosterContainer) {
      cashierRosterContainer.innerHTML = cashiers.map(c => `
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-brand-100 text-brand border border-brand-200 flex items-center justify-center font-bold">
              ${escapeHtml((c.counter.match(/\d+/) || ['\u2022'])[0])}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${escapeHtml(c.counter)}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${c.cashiers.size ? escapeHtml([...c.cashiers].join(', ')) + ' &bull; ' : ''}${c.count} cash settlement${c.count === 1 ? '' : 's'}</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${formatPkr(c.total)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join('');
    }

    if (!cashiers.length) cashierRosterContainer.textContent = 'No cashier payments recorded.';

    // 5. Security Anomaly Alerts
    const alerts = data.recent_security_alerts || [];
    if (securityAlertsContainer) {
      if (alerts.length === 0) {
        securityAlertsContainer.innerHTML = `
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `;
      } else {
        securityAlertsContainer.innerHTML = alerts.map(a => `
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${escapeHtml(a.title || a.anomaly_type || a.action || a.event_type || 'Security Alert')}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${escapeHtml(formatAlertDetails(a))}</p>
            </div>
            <div class="alert-actions">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
                ${escapeHtml(a.severity || 'HIGH')}
              </span>
              <button type="button" class="resolve-alert-btn" data-alert-id="${escapeHtml(a.alert_id || '')}">Resolve</button>
            </div>
          </div>
        `).join('');
        securityAlertsContainer.querySelectorAll('.resolve-alert-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
              await ManagerApi.resolveAlert(btn.dataset.alertId);
              await loadAnalytics();
            } catch (_) { btn.disabled = false; }
          });
        });
      }
    }

    // 6. Session & Cashier Counter Activity Table
    const recentSessions = data.recent_sessions || [];
    if (recentSessionsBody) {
      if (recentSessions.length === 0) {
        recentSessionsBody.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-slate-400">No paid, cleared or cancelled sessions in this period.</td></tr>';
      } else {
        recentSessionsBody.innerHTML = recentSessions.map((s, idx) => {
          const itemCount = (s.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
          const badgeCls = s.status === 'EXIT_CLEARED'
            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
            : s.status === 'PAID'
              ? 'bg-sky-100 text-sky-800 border-sky-200'
              : 'bg-red-100 text-red-700 border-red-200';
          return `
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${escapeHtml(s.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${escapeHtml(s.customer_name)}</td>
              <td class="py-3 px-4">
                ${handledBy(s).counter === '\u2014'
                  ? '<span class="text-slate-400">\u2014</span>'
                  : `<div class="font-semibold text-slate-900">${escapeHtml(handledBy(s).counter)}</div>${handledBy(s).cashier ? `<div class="text-[11px] text-slate-500">${escapeHtml(handledBy(s).cashier)}</div>` : ''}`}
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${escapeHtml(s.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${formatPkr(s.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeCls}">${escapeHtml(s.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${idx}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${itemCount})
                </button>
              </td>
            </tr>
          `;
        }).join('');

        recentSessionsBody.querySelectorAll('.view-session-cart-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const s = recentSessions[Number(btn.getAttribute('data-session-idx'))];
            if (!s || !sessionCartModal) return;
            cartModalTitle.textContent = `Session ${s.session_id} — Cart Details`;
            cartModalSubtitle.textContent = `Customer: ${s.customer_name} • Handled at: ${handledBy(s).counter}${handledBy(s).cashier ? ` (${handledBy(s).cashier})` : ''} • Status: ${s.status}`;
            const rows = (s.items || []).map(it => `
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${escapeHtml(it.name)}<div class="text-[10px] font-mono text-slate-400">${escapeHtml(it.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${it.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${formatPkr(it.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${formatPkr(it.line_total)}</td>
              </tr>
            `).join('');
            cartModalBody.innerHTML = `
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${rows || '<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${formatPkr(s.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${formatPkr(s.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${formatPkr(s.total_amount)}</span></div>
                ${s.cash_received != null ? `<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${formatPkr(s.cash_received)} / ${formatPkr(s.change_returned || 0)}</span></div>` : ''}
              </div>
            `;
            sessionCartModal.classList.remove('hidden');
          });
        });
      }
    }

  } catch (err) {
    if (request !== overviewRequest) return;
    mActiveShoppers.textContent = '—';
    activeDetail.textContent = 'Live count unavailable';
    const status = document.getElementById('analytics-status');
    status.textContent = 'Could not refresh the overview. Use Refresh data to retry.';
    status.classList.remove('hidden');
  }
}

if (refreshMgrBtn) {
  refreshMgrBtn.addEventListener('click', showManagerSection);
}

// ----------------------------------------------------
// TAB 2: Staff & Cashier Access Management
// ----------------------------------------------------
const staffCount = document.getElementById('staff-count');
const staffTableBody = document.getElementById('staff-table-body');
const openAddStaffModalBtn = document.getElementById('open-add-staff-modal-btn');
const closeAddStaffModalBtn = document.getElementById('close-add-staff-modal-btn');
const cancelAddStaffBtn = document.getElementById('cancel-add-staff-btn');
const addStaffModal = document.getElementById('add-staff-modal');
const addStaffForm = document.getElementById('add-staff-form');
const addStaffError = document.getElementById('add-staff-error');

const newStaffName = document.getElementById('new-staff-name');
const newStaffEmail = document.getElementById('new-staff-email');
const newStaffPassword = document.getElementById('new-staff-password');
const newStaffRole = document.getElementById('new-staff-role');
const saveStaffBtn = document.getElementById('save-staff-btn');

async function loadStaff() {
  if (!staffTableBody) return;
  try {
    const res = await ManagerApi.getStaff();
    const staffList = res.data || [];

    if (staffCount) staffCount.textContent = staffList.length;

    if (staffList.length === 0) {
      staffTableBody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>`;
      return;
    }

    staffTableBody.innerHTML = staffList.map(s => {
      const isActive = s.status === 'ACTIVE';
      const roleColor = s.role === 'ADMIN' ? 'bg-purple-100 text-purple-800 border-purple-200' :
                        s.role === 'CASHIER' ? 'bg-brand-100 text-brand border-brand-200' :
                        s.role === 'GATE_GUARD' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        'bg-amber-100 text-amber-800 border-amber-200';


      return `
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${s.name || 'Staff User'}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${s.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${roleColor}">
              ${s.role}
            </span>
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-700 text-xs font-semibold">
            ${s.email}
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-600 text-xs">
            ${s.password ? `
              <div class="inline-flex items-center space-x-2">
                <span class="staff-pw-value" data-pw="${String(s.password).replace(/"/g, '&quot;')}">••••••••</span>
                <button type="button" class="toggle-pw-btn text-[11px] font-sans font-semibold text-brand hover:underline">Show</button>
              </div>
            ` : `<span class="text-slate-400 font-sans italic">Set via Reset</span>`}
          </td>

          <td class="py-3.5 px-5">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}">
              <span class="w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-red-500'} mr-1.5"></span>
              ${s.status}
            </span>
          </td>
          <td class="py-3.5 px-5 text-right space-x-2">
            <button 
              type="button" 
              data-password-id="${s.id}" 
              data-password-email="${s.email}" 
              class="reset-password-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
            >
              Set Password
            </button>
            <button 
              type="button" 
              data-toggle-id="${s.id}" 
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${isActive ? 'border-amber-300 text-amber-700 hover:bg-amber-50' : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'} transition"
            >
              ${isActive ? 'Disable' : 'Enable'}
            </button>
            <button 
              type="button" 
              data-delete-id="${s.id}" 
              class="delete-staff-btn px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
            >
              Delete
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach Show/Hide Password Handlers
    document.querySelectorAll('.toggle-pw-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const container = e.currentTarget.closest('div');
        const span = container.querySelector('.staff-pw-value');
        const isHidden = span.textContent === '••••••••';
        span.textContent = isHidden ? span.getAttribute('data-pw') : '••••••••';
        e.currentTarget.textContent = isHidden ? 'Hide' : 'Show';
      });
    });

    // Attach Set Password Handlers
    document.querySelectorAll('.reset-password-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const staffId = e.currentTarget.getAttribute('data-password-id');
        const staffEmail = e.currentTarget.getAttribute('data-password-email');
        const newPassword = window.prompt(`Enter new password for ${staffEmail} (min 6 characters):`);
        if (!newPassword) return;
        if (newPassword.length < 6) {
          alert('Password must be at least 6 characters.');
          return;
        }
        try {
          await ManagerApi.updateStaffAccess(staffId, { password: newPassword });
          alert(`Password updated for ${staffEmail}.`);
          loadStaff();
        } catch (err) {
          alert(`Error updating password: ${err.message}`);
        }
      });
    });

    // Attach Toggle Handlers
    document.querySelectorAll('.toggle-staff-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const staffId = e.currentTarget.getAttribute('data-toggle-id');
        try {
          await ManagerApi.toggleStaffStatus(staffId);
          loadStaff();
        } catch (err) {
          alert(`Error updating staff access: ${err.message}`);
        }
      });
    });

    // Attach Delete Handlers
    document.querySelectorAll('.delete-staff-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const staffId = e.currentTarget.getAttribute('data-delete-id');
        if (confirm(`Are you sure you want to delete staff account [${staffId}]?`)) {
          try {
            await ManagerApi.deleteStaff(staffId);
            loadStaff();
          } catch (err) {
            alert(`Error deleting staff: ${err.message}`);
          }
        }
      });
    });

  } catch (err) {
    staffTableBody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${err.message}</td></tr>`;
  }
}

// Add Staff Modal Controls
if (openAddStaffModalBtn) {
  openAddStaffModalBtn.addEventListener('click', () => {
    addStaffError.classList.add('hidden');
    addStaffModal.classList.remove('hidden');
  });
}

function closeAddStaffModal() {
  if (addStaffModal) addStaffModal.classList.add('hidden');
  if (addStaffForm) addStaffForm.reset();
}

if (closeAddStaffModalBtn) closeAddStaffModalBtn.addEventListener('click', closeAddStaffModal);
if (cancelAddStaffBtn) cancelAddStaffBtn.addEventListener('click', closeAddStaffModal);

if (addStaffForm) {
  addStaffForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    addStaffError.classList.add('hidden');

    const name = newStaffName.value.trim();
    const email = newStaffEmail.value.trim();
    const password = newStaffPassword.value.trim();
    const role = newStaffRole.value;

    saveStaffBtn.disabled = true;
    saveStaffBtn.textContent = 'Saving...';

    try {
      await ManagerApi.createStaff({ name, email, password, role });
      closeAddStaffModal();
      loadStaff();
      alert(`Staff member ${name} created successfully! You can now share ${email} and password to log in.`);
    } catch (err) {
      addStaffError.textContent = err.message || 'Failed to create staff member.';
      addStaffError.classList.remove('hidden');
    } finally {
      saveStaffBtn.disabled = false;
      saveStaffBtn.textContent = 'Create Staff & Grant Access';
    }
  });
}

// ----------------------------------------------------
// TAB 3: Gate Screens & Stations Control
// ----------------------------------------------------
const stationsGrid = document.getElementById('stations-grid');

const stationForm = document.getElementById('new-station');
const stationDialog = document.getElementById('station-dialog');
const stationMessage = document.getElementById('station-form-status');
const cancelStation = document.getElementById('cancel-station');
const saveStation = stationForm.querySelector('[type="submit"]');
document.getElementById('open-station').addEventListener('click', () => {
  stationForm.reset();
  stationMessage.textContent = '';
  stationDialog.showModal();
});
cancelStation.addEventListener('click', () => stationDialog.close());
stationDialog.addEventListener('cancel', event => {
  if (saveStation.disabled) event.preventDefault();
});
stationForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (saveStation.disabled) return;
  saveStation.disabled = cancelStation.disabled = true;
  stationMessage.textContent = 'Saving station...';
  try {
    const { data } = await ManagerApi.createStation(Object.fromEntries(new FormData(stationForm)));
    rememberStations([...(lastDirectory?.rows || []).filter(row => row.id !== data.id), data]);
    stationDialog.close();
    document.getElementById('station-feedback').textContent = data.name + ' added.';
    await loadStations();
  } catch (error) {
    stationMessage.textContent = error.message;
  } finally {
    saveStation.disabled = cancelStation.disabled = false;
  }
});

function escapeStationText(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

let stationRetry;
let stationRequest = 0;
// Only cache directory fields. Never restore controls or live state from storage.
const directoryKey = StaffAuth.currentUid && 'happy-mart:stations:v1:' + StaffAuth.currentUid;
let lastDirectory;
try {
  const saved = directoryKey && JSON.parse(sessionStorage.getItem(directoryKey));
  if (Array.isArray(saved?.rows) && Number.isFinite(saved.time)) lastDirectory = saved;
} catch { /* Storage may be disabled. */ }

function rememberStations(stations) {
  lastDirectory = {
    time: Date.now(),
    rows: stations.map(({ id, name, location }) => ({ id, name, location })),
  };
  try {
    if (directoryKey) sessionStorage.setItem(directoryKey, JSON.stringify(lastDirectory));
  } catch { /* Keep the in-memory copy. */ }
}

async function loadStations() {
  if (!stationsGrid) return;
  clearTimeout(stationRetry);
  const request = ++stationRequest;
  const add = document.getElementById('open-station');
  const feedback = document.getElementById('station-feedback');
  add.disabled = true;
  stationsGrid.inert = true;
  refreshMgrBtn.disabled = true;
  try {
    const res = await ManagerApi.getStations();
    if (request !== stationRequest) return;
    const stations = res.data || [];
    rememberStations(stations);
    if (feedback.dataset.offline) {
      feedback.textContent = '';
      delete feedback.dataset.offline;
    }
    add.disabled = false;

    stationsGrid.innerHTML = stations.map(st => {
      const isGate = st.type === 'GATE';
      const isEnabled = st.enabled !== false;
      const isLocked = st.is_locked === true;

      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${isGate ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-brand-50 text-brand border-brand-200'} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${isGate
                    ? '<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>'
                    : '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${isEnabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}">
                <span class="w-2 h-2 rounded-full ${isEnabled ? 'bg-emerald-500' : 'bg-red-500'} mr-1.5 animate-pulse"></span>
                ${isEnabled ? (st.status === 'REGISTERED' ? 'REGISTERED' : 'ONLINE & ACTIVE') : 'DISABLED'}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${escapeStationText(st.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${escapeStationText(st.location || 'Happy Mart Retail Floor')}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${escapeStationText(st.id)} &bull; Type: ${escapeStationText(st.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${isEnabled ? 'text-emerald-700' : 'text-slate-400'}">${isEnabled ? 'Screen Enabled' : 'Screen Turned Off'}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${escapeStationText(st.id)}" 
                data-station-enabled="${isEnabled}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${isEnabled ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100' : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'} transition"
              >
                ${isEnabled ? 'Disable Screen' : 'Enable Screen'}
              </button>

              ${currentUser?.role === 'ADMIN' ? `
                <button
                  type="button"
                  data-station-id="${escapeStationText(st.id)}"
                  data-station-name="${escapeStationText(st.name)}"
                  class="delete-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border border-red-300 bg-white text-red-700 hover:bg-red-50 transition"
                >
                  Delete
                </button>
              ` : ''}

              ${isGate ? `
                <button 
                  type="button" 
                  data-station-id="${escapeStationText(st.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-50 text-brand border border-brand-200 hover:bg-brand-100 transition"
                >
                  Force Unlock
                </button>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    if (!stations.length) {
      stationsGrid.textContent = 'No stations registered. Select Add station to register a gate or cashier counter.';
    }

    document.querySelectorAll('.toggle-station-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const stationId = e.currentTarget.getAttribute('data-station-id');
        const currentlyEnabled = e.currentTarget.getAttribute('data-station-enabled') === 'true';
        try {
          await ManagerApi.toggleStation(stationId, !currentlyEnabled);
          loadStations();
        } catch (err) {
          alert(`Error updating station: ${err.message}`);
        }
      });
    });

    document.querySelectorAll('.delete-station-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const button = e.currentTarget;
        const name = button.getAttribute('data-station-name') || 'this station';
        if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
        button.disabled = true;
        try {
          await ManagerApi.deleteStation(button.getAttribute('data-station-id'));
          loadStations();
        } catch {
          button.disabled = false; // the failure popup already explains why
        }
      });
    });

    // Attach Unlock Handlers
    document.querySelectorAll('.unlock-gate-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const stationId = e.currentTarget.getAttribute('data-station-id');
        alert(`Emergency unlock signal sent to turnstile [${stationId}]. Turnstile opened for 10 seconds.`);
      });
    });

  } catch (err) {
    if (request !== stationRequest) return;
    const error = err.data?.error;
    const quota = error?.code === 'DATABASE_QUOTA' || error?.code === 8 ||
      /RESOURCE_EXHAUSTED|Quota exceeded/i.test(err.message);
    if (!quota) {
      stationsGrid.textContent = 'Failed to load stations: ' + err.message;
      return;
    }
    const directory = lastDirectory?.rows || [];
    feedback.dataset.offline = 'true';
    const source = lastDirectory
      ? 'Last synced ' + new Date(lastDirectory.time).toLocaleString() + '. ' +
        (directory.length ? 'Read-only list. ' : 'No stations were registered at that time. ')
      : 'No saved copy is available in this tab. ';
    feedback.textContent = 'Database quota reached. Cannot load live stations. ' + source + 'Retrying in one minute.';
    stationsGrid.replaceChildren(...directory.map(station => {
      const card = document.createElement('article');
      card.className = 'bg-white rounded-2xl border border-slate-200 p-6 shadow-sm';
      const title = document.createElement('strong');
      title.textContent = station.name;
      const location = document.createElement('p');
      location.textContent = station.location || station.id;
      card.append(title, location);
      return card;
    }));
    stationRetry = setTimeout(() => {
      if (!document.hidden && location.hash === '#stations') loadStations();
    }, 60000);
  } finally {
    if (request === stationRequest) {
      stationsGrid.inert = false;
      refreshMgrBtn.disabled = false;
    }
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && location.hash === '#stations' &&
      document.getElementById('station-feedback').dataset.offline && !refreshMgrBtn.disabled) loadStations();
});
window.addEventListener('hashchange', showManagerSection);
showManagerSection();

// Refresh only the visible overview.
setInterval(() => {
  const analyticsView = document.getElementById('view-analytics');
  if (Date.now() >= nextOverview && !document.hidden && analyticsView && !analyticsView.classList.contains('hidden')) {
    loadAnalytics();
  }
}, 60000);
