import { CashierApi, StaffAuth, StaffRoles } from './api.js';

// Auth State Check
const cashierUser = StaffAuth.getUser();
if (!cashierUser || (cashierUser.role !== 'CASHIER' && cashierUser.role !== 'ADMIN' && cashierUser.role !== 'STORE_MANAGER')) {
  window.location.replace('/index.html');
  throw new Error('Staff sign-in required');
}

const cashierName = document.getElementById('cashier-name');
if (cashierName && cashierUser) {
  cashierName.textContent = cashierUser.name || cashierUser.email;
}

const cashierLogoutBtn = document.getElementById('cashier-logout-btn');
if (cashierLogoutBtn) {
  cashierLogoutBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    window.location.href = '/index.html';
  });
}

let currentSession = null;
let payableTotal = 0;

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchError = document.getElementById('search-error');
const searchErrorText = document.getElementById('search-error-text');

const settlementCard = document.getElementById('settlement-card');
const sessionStatusBadge = document.getElementById('session-status-badge');
const activeSessionPill = document.getElementById('active-session-pill');
const cashReceivedInput = document.getElementById('cash-received-input');
const changeDueDisplay = document.getElementById('change-due-display');
const settleForm = document.getElementById('settle-form');
const settleBtn = document.getElementById('settle-btn');
const settleError = document.getElementById('settle-error');
const settleErrorText = document.getElementById('settle-error-text');
const settleSuccess = document.getElementById('settle-success');
const settleSuccessMeta = document.getElementById('settle-success-meta');

const billSessionId = document.getElementById('bill-session-id');
const cartItemsContainer = document.getElementById('cart-items-container');
const subtotalVal = document.getElementById('subtotal-val');
const taxVal = document.getElementById('tax-val');
const totalVal = document.getElementById('total-val');
const exactCashBtn = document.getElementById('exact-cash-btn');

// Format PKR Currency
function formatPkr(val) {
  return `PKR ${Number(val || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Update Change Display
function updateChange() {
  const cash = parseFloat(cashReceivedInput.value) || 0;
  const change = Math.round((cash - payableTotal) * 100) / 100;

  if (change >= 0) {
    changeDueDisplay.textContent = formatPkr(change);
    changeDueDisplay.className = 'text-2xl font-extrabold font-mono text-emerald-700';
  } else {
    changeDueDisplay.textContent = `Short: ${formatPkr(Math.abs(change))}`;
    changeDueDisplay.className = 'text-2xl font-extrabold font-mono text-red-600';
  }
}

cashReceivedInput.addEventListener('input', updateChange);

// Preset Add Buttons
document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const add = parseFloat(btn.dataset.add) || 0;
    const current = parseFloat(cashReceivedInput.value) || 0;
    cashReceivedInput.value = (current + add).toFixed(2);
    updateChange();
  });
});

exactCashBtn.addEventListener('click', () => {
  cashReceivedInput.value = payableTotal.toFixed(2);
  updateChange();
});

// Quick Queue Buttons
document.querySelectorAll('.quick-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    searchInput.value = btn.dataset.id;
    searchForm.dispatchEvent(new Event('submit'));
  });
});

// Search Session Handler
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;

  searchError.classList.add('hidden');
  searchBtn.disabled = true;
  searchBtn.innerHTML = '<span>Looking up...</span>';

  try {
    const res = await CashierApi.lookupSession(query);
    const session = res.data?.session || res.data;
    if (!session || !session.session_id) {
      throw new Error(`No session found matching ID "${query}".`);
    }
    currentSession = session;
    payableTotal = session.total_amount || 0;

    // Populate Right Column Bill Slip
    billSessionId.textContent = session.session_id;
    subtotalVal.textContent = formatPkr(session.subtotal);
    taxVal.textContent = formatPkr(session.tax_amount);
    totalVal.textContent = formatPkr(session.total_amount);

    if (session.items && session.items.length > 0) {
      cartItemsContainer.innerHTML = session.items.map(item => `
        <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <p class="font-semibold text-slate-900">${item.name}</p>
            <p class="text-slate-500 font-mono text-[11px]">Barcode: ${item.barcode} &bull; Qty: ${item.quantity}</p>
          </div>
          <div class="text-right font-mono">
            <span class="text-slate-900 font-bold">${formatPkr(item.total_price)}</span>
            <span class="text-slate-500 block text-[10px]">${formatPkr(item.unit_price)} each</span>
          </div>
        </div>
      `).join('');
    } else {
      cartItemsContainer.innerHTML = `<div class="p-4 text-center text-slate-400 text-xs font-medium">No items in cart</div>`;
    }

    // Enable Settlement Card
    settlementCard.classList.remove('opacity-60', 'pointer-events-none');
    sessionStatusBadge.textContent = session.status;

    if (session.status === 'PAID' || session.status === 'EXIT_CLEARED') {
      sessionStatusBadge.className = 'px-2.5 py-0.5 rounded-full text-xs font-semibold badge-soft-green';
      settleBtn.disabled = true;
      settleBtn.textContent = 'Session Already Settled & Paid';
    } else {
      sessionStatusBadge.className = 'px-2.5 py-0.5 rounded-full text-xs font-semibold badge-soft-amber';
      settleBtn.disabled = false;
      settleBtn.textContent = 'Confirm Payment & Settle';
    }

    // Pre-fill exact total & display loaded session
    if (activeSessionPill) activeSessionPill.textContent = session.session_id;
    cashReceivedInput.value = payableTotal.toFixed(2);
    updateChange();
    document.getElementById('cash-otp').value = '';
    document.getElementById('cash-otp').focus();

  } catch (err) {
    searchErrorText.textContent = err.message || 'Session lookup failed';
    searchError.classList.remove('hidden');
    settlementCard.classList.add('opacity-60', 'pointer-events-none');
  } finally {
    searchBtn.disabled = false;
    searchBtn.innerHTML = '<span>Search</span>';
  }
});

// Settlement Submission Handler
settleForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentSession) return;

  const sessionId = currentSession.session_id;
  const cash = parseFloat(cashReceivedInput.value) || 0;

  if (cash < payableTotal) {
    settleErrorText.textContent = `Insufficient cash. Total payable is ${formatPkr(payableTotal)}`;
    settleError.classList.remove('hidden');
    return;
  }

  settleError.classList.add('hidden');
  settleSuccess.classList.add('hidden');
  settleBtn.disabled = true;
  settleBtn.innerHTML = '<span>Verifying & Settling...</span>';

  try {
    const res = await CashierApi.verifyPayment({
      sessionId: currentSession.session_id,
      cashReceived: cash,
      cashOtp: document.getElementById('cash-otp').value.trim(),
      cashierUid: StaffAuth.currentUid,
      counterId: 'Counter #01'
    });

    settleSuccess.classList.remove('hidden');
    settleSuccessMeta.textContent = `Settled at Counter #01. Change returned: ${formatPkr(res.data?.change_returned || 0)}. Receipt #${res.data?.receipt_no || 'ISSUED'}`;
    sessionStatusBadge.textContent = 'PAID';
    sessionStatusBadge.className = 'px-2.5 py-0.5 rounded-full text-xs font-semibold badge-soft-green';
    settleBtn.textContent = 'Payment Completed';

  } catch (err) {
    settleErrorText.textContent = err.message || 'Settlement Failed';
    settleError.classList.remove('hidden');
    settleBtn.disabled = false;
    settleBtn.innerHTML = '<span>Confirm Payment & Settle</span>';
  }
});
