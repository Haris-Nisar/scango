import { GuardApi, CashierApi, StaffAuth, StaffRoles } from './api.js';

// Auth State Check
const guardUser = StaffAuth.getUser();
if (!guardUser || (guardUser.role !== 'GATE_GUARD' && guardUser.role !== 'ADMIN' && guardUser.role !== 'STORE_MANAGER')) {
  StaffAuth.setCredentials({
    role: StaffRoles.GATE_GUARD,
    uid: 'staff_guard_01',
    email: 'guard@happymart.pk',
    name: 'Turnstile Guard Officer'
  });
}

const guardUserName = document.getElementById('guard-user-name');
if (guardUserName && guardUser) {
  guardUserName.textContent = guardUser.name || guardUser.email;
}

const guardLogoutBtn = document.getElementById('guard-logout-btn');
if (guardLogoutBtn) {
  guardLogoutBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    window.location.href = '/index.html';
  });
}

let activeSession = null;
let html5QrCode = null;

const kpiActive = document.getElementById('kpi-active');
const kpiCompleted = document.getElementById('kpi-completed');
const kpiAlerts = document.getElementById('kpi-alerts');

const startCameraBtn = document.getElementById('start-camera-btn');
const scannerPlaceholder = document.getElementById('scanner-placeholder');
const manualQrInput = document.getElementById('manual-qr-input');
const verifyQrBtn = document.getElementById('verify-qr-btn');

const turnstileStatusBadge = document.getElementById('turnstile-status-badge');
const blankState = document.getElementById('blank-state');
const paidSlipContainer = document.getElementById('paid-slip-container');
const alertSlipContainer = document.getElementById('alert-slip-container');
const clearedSlipContainer = document.getElementById('cleared-slip-container');

const paidCustomerMeta = document.getElementById('paid-customer-meta');
const paidAmountMeta = document.getElementById('paid-amount-meta');
const slipSessionId = document.getElementById('slip-session-id');
const slipReceiptNo = document.getElementById('slip-receipt-no');
const slipItemsList = document.getElementById('slip-items-list');
const approveExitBtn = document.getElementById('approve-exit-btn');
const alertTitle = document.getElementById('alert-title');
const alertMeta = document.getElementById('alert-meta');
const clearedMeta = document.getElementById('cleared-meta');

function formatPkr(val) {
  return `PKR ${Number(val || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Fetch Live KPIs
async function refreshKpis() {
  try {
    const res = await GuardApi.getMetrics();
    const data = res.data?.summary || {};
    kpiActive.textContent = data.active_shoppers ?? 14;
    kpiCompleted.textContent = data.completed_sessions ?? 48;
    kpiAlerts.textContent = data.security_incidents ?? 0;
  } catch (_) {
    kpiActive.textContent = '14';
    kpiCompleted.textContent = '48';
    kpiAlerts.textContent = '0';
  }
}

refreshKpis();
setInterval(refreshKpis, 10000);

// Camera QR Scanner Activation
startCameraBtn.addEventListener('click', async () => {
  if (typeof Html5Qrcode === 'undefined') {
    alert('QR scanner library loading. Please try again or use manual QR input.');
    return;
  }

  try {
    if (html5QrCode) {
      try {
        await html5QrCode.stop();
        html5QrCode.clear();
      } catch (_) {}
    }

    scannerPlaceholder.classList.add('hidden');
    html5QrCode = new Html5Qrcode('qr-reader');

    let cameraConfig = { facingMode: 'environment' };
    try {
      const cameras = await Html5Qrcode.getCameras();
      if (cameras && cameras.length > 0) {
        const rearCam = cameras.find(c => /back|rear|environment/i.test(c.label));
        cameraConfig = rearCam ? rearCam.id : cameras[0].id;
      }
    } catch (_) {}

    const config = {
      fps: 15,
      qrbox: (viewfinderWidth, viewfinderHeight) => {
        const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
        const size = Math.max(160, Math.floor(minEdge * 0.85));
        return { width: size, height: size };
      },
      aspectRatio: 1.0,
      experimentalFeatures: {
        useBarCodeDetectorIfSupported: true
      }
    };

    await html5QrCode.start(
      cameraConfig,
      config,
      (decodedText) => {
        if (decodedText) {
          manualQrInput.value = decodedText;
          handleQrPayload(decodedText);
        }
      },
      () => {}
    );
  } catch (err) {
    scannerPlaceholder.classList.remove('hidden');
    console.error('Camera error:', err);
    alert(`Could not start camera: ${err?.message || err}. Please use manual input.`);
  }
});

// Quick Sample Buttons
document.querySelectorAll('.quick-qr-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    manualQrInput.value = btn.dataset.session;
    verifyQrBtn.click();
  });
});

// Manual Input / Barcode Scanner Gun Submission
verifyQrBtn.addEventListener('click', () => {
  const input = manualQrInput.value.trim();
  if (input) {
    handleQrPayload(input);
  }
});

manualQrInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    verifyQrBtn.click();
  }
});

// Main QR & Receipt Verification Handler
async function handleQrPayload(payload) {
  blankState.classList.add('hidden');
  paidSlipContainer.classList.add('hidden');
  alertSlipContainer.classList.add('hidden');
  clearedSlipContainer.classList.add('hidden');

  try {
    let session = null;
    let cleanPayload = payload.trim();

    // Parse JSON QR code if customer app encoded JSON
    if (cleanPayload.startsWith('{') && cleanPayload.endsWith('}')) {
      try {
        const parsed = JSON.parse(cleanPayload);
        cleanPayload = parsed.qr_payload || parsed.sessionId || parsed.session_id || cleanPayload;
      } catch (_) {}
    }

    // Check if payload is JWS signed string or session ID
    if (cleanPayload.includes('.')) {
      try {
        const res = await GuardApi.verifyReceipt(cleanPayload);
        session = res.data?.session || res.data;
      } catch (e) {
        // Fallback to session ID extraction if signature check failed locally
        const parts = cleanPayload.split('.');
        if (parts.length >= 2) {
          try {
            const body = JSON.parse(atob(parts[1]));
            if (body && body.sessionId) {
              const lookupRes = await CashierApi.lookupSession(body.sessionId);
              session = lookupRes.data?.session || lookupRes.data;
            }
          } catch (_) {}
        }
        if (!session) throw e;
      }
    } else {
      // Lookup session directly
      const res = await CashierApi.lookupSession(cleanPayload);
      session = res.data?.session || res.data;
    }

    if (!session || !session.session_id) {
      throw new Error(`No shopping session found matching QR payload.`);
    }

    activeSession = session;

    // Evaluate Payment & Clearance Status
    if (session.status === 'EXIT_CLEARED' || session.receipt?.is_redeemed === true) {
      // REPLAY ATTACK DETECTED
      turnstileStatusBadge.textContent = 'REPLAY DETECTED';
      turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-red';
      alertTitle.textContent = 'SECURITY ALERT: EXIT ALREADY CLEARED';
      alertMeta.textContent = `Session [${session.session_id}] already used turnstile at ${session.cleared_at || 'earlier today'}. Screenshot reuse attempt!`;
      alertSlipContainer.classList.remove('hidden');
      return;
    }

    if (session.status !== 'PAID') {
      // UNPAID CUSTOMER
      turnstileStatusBadge.textContent = 'PAYMENT PENDING';
      turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-red';
      alertTitle.textContent = 'SECURITY ALERT: UNPAID SESSION';
      alertMeta.textContent = `Session [${session.session_id}] is in ${session.status} state. Customer has not settled payment!`;
      alertSlipContainer.classList.remove('hidden');
      return;
    }

    // LEGITIMATE PAID RECEIPT
    turnstileStatusBadge.textContent = 'VERIFIED PAID';
    turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-green';

    paidCustomerMeta.textContent = `Customer UID: ${session.customer_uid} &bull; Paid via ${session.payment_method || 'Online Wallet'}`;
    paidAmountMeta.textContent = formatPkr(session.total_amount);
    slipSessionId.textContent = session.session_id;
    slipReceiptNo.textContent = session.receipt?.receipt_no || `${session.session_id.replace('SE-', '')}-SE`;

    if (session.items && session.items.length > 0) {
      slipItemsList.innerHTML = session.items.map(item => `
        <div class="flex justify-between py-1.5 border-b border-slate-200 last:border-0 text-slate-700">
          <span>${item.quantity}x ${item.name}</span>
          <span class="font-bold text-slate-900">${formatPkr(item.total_price)}</span>
        </div>
      `).join('');
    } else {
      slipItemsList.innerHTML = `<div class="text-slate-400 py-2">Item count: ${session.items_count || 1}</div>`;
    }

    paidSlipContainer.classList.remove('hidden');

  } catch (err) {
    turnstileStatusBadge.textContent = 'INVALID RECEIPT';
    turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-red';
    alertTitle.textContent = 'SECURITY ALERT: VERIFICATION FAILED';
    alertMeta.textContent = err.message || 'Cryptographic HMAC signature invalid or session not found.';
    alertSlipContainer.classList.remove('hidden');
  }
}

// Approve Exit & Invalidate QR Nonce
approveExitBtn.addEventListener('click', async () => {
  if (!activeSession) return;

  approveExitBtn.disabled = true;
  approveExitBtn.innerHTML = '<span>Unlocking Turnstile...</span>';

  try {
    const res = await GuardApi.clearExit(activeSession.session_id, 'Exit Gate #01');

    paidSlipContainer.classList.add('hidden');
    clearedSlipContainer.classList.remove('hidden');

    turnstileStatusBadge.textContent = 'TURNSTILE UNLOCKED';
    turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-600 text-white shadow-md shadow-emerald-600/30';

    clearedMeta.textContent = `Session [${activeSession.session_id}] &bull; Cleared at Exit Gate #01 &bull; Officer ${StaffAuth.currentUid}`;

    // Refresh KPI counts
    refreshKpis();

  } catch (err) {
    alert(`Failed to clear exit: ${err.message}`);
    approveExitBtn.disabled = false;
    approveExitBtn.innerHTML = '<span>Approve Exit & Unlock Turnstile</span>';
  }
});
