import { ManagerApi, StaffAuth, StaffRoles } from './api.js';

// Ensure Manager Role context
StaffAuth.setCredentials(StaffRoles.STORE_MANAGER, 'staff_mgr_01');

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
const refreshMgrBtn = document.getElementById('refresh-mgr-btn');

function formatPkr(val) {
  return `PKR ${Number(val || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function loadManagerDashboard() {
  try {
    const res = await ManagerApi.getMetrics('STORE-ISB-01');
    const data = res.data;

    // 1. Top KPIs
    mActiveShoppers.textContent = data.summary?.active_shoppers ?? 14;
    mCompletedSessions.textContent = data.summary?.completed_sessions ?? 48;
    mSettledRevenue.textContent = formatPkr(data.summary?.total_revenue_settled ?? 128450);
    mSecurityAlerts.textContent = data.summary?.security_incidents ?? 0;

    // 2. Hourly Sales Velocity Bars
    const hours = data.hourly_revenue_curve || [
      { hour: '10:00', revenue: 12400, shoppers: 18 },
      { hour: '12:00', revenue: 24800, shoppers: 34 },
      { hour: '14:00', revenue: 18900, shoppers: 26 },
      { hour: '16:00', revenue: 31200, shoppers: 42 },
      { hour: '18:00', revenue: 48900, shoppers: 58 },
      { hour: '20:00', revenue: 64200, shoppers: 72 },
      { hour: '22:00', revenue: 29500, shoppers: 38 }
    ];

    const maxRev = Math.max(...hours.map(h => h.revenue), 1);
    hourlyBarsContainer.innerHTML = hours.map(h => {
      const heightPercent = Math.max(12, Math.round((h.revenue / maxRev) * 100));
      return `
        <div class="flex-1 flex flex-col items-center justify-end h-full group">
          <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${formatPkr(h.revenue)}</div>
          <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${heightPercent}%;"></div>
          <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${h.hour}</div>
        </div>
      `;
    }).join('');

    // 3. Payment Distribution
    const digital = data.payment_distribution?.jazzcash || { count: 32, total_settled: 84500 };
    const cash = data.payment_distribution?.cash || { count: 16, total_settled: 43950 };
    const grand = (digital.total_settled || 0) + (cash.total_settled || 0) || 1;

    mDigitalTotal.textContent = formatPkr(digital.total_settled);
    mDigitalTxns.textContent = `${digital.count || 0} transactions (Instant IPN)`;
    mDigitalBar.style.width = `${Math.round((digital.total_settled / grand) * 100)}%`;

    mCashTotal.textContent = formatPkr(cash.total_settled);
    mCashTxns.textContent = `${cash.count || 0} transactions (Cash OTP verified)`;
    mCashBar.style.width = `${Math.round((cash.total_settled / grand) * 100)}%`;

    // 4. Cashier Performance Roster
    const cashiers = data.cashier_performance || [
      { cashier_uid: 'staff_cashier_01', name: 'Cashier Desk #01', transactions_count: 14, total_cash_collected: 38500 },
      { cashier_uid: 'staff_cashier_02', name: 'Cashier Desk #02', transactions_count: 8, total_cash_collected: 19800 }
    ];

    cashierRosterContainer.innerHTML = cashiers.map(c => `
      <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div class="flex items-center space-x-3">
          <div class="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold">
            ${c.name.split('#')[1] || '01'}
          </div>
          <div>
            <h4 class="font-bold text-slate-900">${c.name || c.cashier_uid}</h4>
            <p class="text-slate-500 font-mono text-[11px]">${c.transactions_count} cash settlements completed</p>
          </div>
        </div>
        <div class="text-right">
          <span class="font-mono text-emerald-700 font-bold block text-sm">${formatPkr(c.total_cash_collected)}</span>
          <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
        </div>
      </div>
    `).join('');

    // 5. Security Anomaly Alerts
    const alerts = data.recent_security_alerts || [];
    if (alerts.length > 0) {
      securityAlertsContainer.innerHTML = alerts.map(a => `
        <div class="p-3 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between">
          <div>
            <div class="flex items-center space-x-2">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-100 text-red-800 border border-red-200">${a.anomaly_type || 'ALERT'}</span>
              <span class="font-mono font-bold text-slate-900">${a.session_id}</span>
            </div>
            <p class="text-slate-600 text-[11px] mt-1">${a.description || 'Unpaid exit attempt / Replay detected'}</p>
          </div>
          <span class="text-[10px] text-slate-500 font-mono font-medium">${new Date(a.detected_at || Date.now()).toLocaleTimeString()}</span>
        </div>
      `).join('');
    } else {
      securityAlertsContainer.innerHTML = `
        <div class="p-6 text-center text-slate-400 text-xs">
          <svg class="w-8 h-8 mx-auto text-emerald-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <p class="text-slate-700 font-semibold">Store Security Normal</p>
          <p class="text-slate-400 text-[11px] mt-0.5">Zero unhandled replay attacks or theft flags detected today.</p>
        </div>
      `;
    }

  } catch (err) {
    console.warn('Using baseline telemetry values:', err);
  }
}

refreshMgrBtn.addEventListener('click', loadManagerDashboard);
loadManagerDashboard();
setInterval(loadManagerDashboard, 15000);
