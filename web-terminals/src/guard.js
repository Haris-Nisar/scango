import { initGateDashboard } from './gateDashboard.js';
import { Html5Qrcode } from 'html5-qrcode';
import { GuardApi, CashierApi, StaffAuth, StaffRoles } from './api.js';

// Auth State Check
const guardUser = StaffAuth.getUser();
if (!guardUser || (guardUser.role !== 'GATE_GUARD' && guardUser.role !== 'ADMIN' && guardUser.role !== 'STORE_MANAGER')) {
  window.location.replace('/index.html');
  throw new Error('Staff sign-in required');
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
const slipTransactionTime = document.getElementById('slip-transaction-time');
const slipItemsList = document.getElementById('slip-items-list');
const approveExitBtn = document.getElementById('approve-exit-btn');
const printVerifiedReceiptBtn = document.getElementById('print-verified-receipt-btn');
const alertTitle = document.getElementById('alert-title');
const alertMeta = document.getElementById('alert-meta');
const clearedMeta = document.getElementById('cleared-meta');

function formatPkr(val) {
  return `PKR ${Number(val || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Camera QR Scanner Activation
startCameraBtn.addEventListener('click', async () => {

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
        if (decodedText && !activeSession && !verifying && decodedText !== manualQrInput.value) {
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
let verifying = false;
async function handleQrPayload(payload) {
  if (verifying) return;
  verifying = true;
  activeSession = null;
  approveExitBtn.disabled = true;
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
        cleanPayload = parsed.raw_qr_payload || parsed.qr_payload || cleanPayload;
      } catch (_) {}
    }

    const verification = await GuardApi.verifyReceipt(cleanPayload);
    const result = verification.data || {};
    session = result.session;
    // The backend answers isValid=false with status ALREADY_REDEEMED or UNPAID
    // (and the session) for genuine receipts that must not exit. Those go to
    // the REPLAY / UNPAID alerts below; anything else invalid is a failed check.
    const isReplay = result.status === 'ALREADY_REDEEMED';
    const isUnpaid = result.status === 'UNPAID';
    if (!session?.session_id || (!result.isValid && !isReplay && !isUnpaid)) {
      throw new Error(result.reason || 'Receipt could not be verified.');
    }

    // Evaluate Payment & Clearance Status
    if (isReplay || session.status === 'EXIT_CLEARED' || session.receipt?.is_redeemed === true) {
      // REPLAY ATTACK DETECTED
      turnstileStatusBadge.textContent = 'REPLAY DETECTED';
      turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-red';
      alertTitle.textContent = 'SECURITY ALERT: EXIT ALREADY CLEARED';
      alertMeta.textContent = `Session [${session.session_id}] already used turnstile at ${session.cleared_at || 'earlier today'}. Screenshot reuse attempt!`;
      alertSlipContainer.classList.remove('hidden');
      return;
    }

    if (isUnpaid || !result.isValid || session.status !== 'PAID') {
      // UNPAID CUSTOMER
      turnstileStatusBadge.textContent = 'PAYMENT PENDING';
      turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-red';
      alertTitle.textContent = 'SECURITY ALERT: UNPAID SESSION';
      alertMeta.textContent = `Session [${session.session_id}] is in ${session.status} state. Customer has not settled payment!`;
      alertSlipContainer.classList.remove('hidden');
      return;
    }

    activeSession = session;
    // LEGITIMATE PAID RECEIPT
    turnstileStatusBadge.textContent = 'VERIFIED PAID';
    turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-green';

    paidCustomerMeta.textContent = `Customer ${session.customer_name || session.customer_uid} | ${session.payment_method || 'Payment verified'}`;
    paidAmountMeta.textContent = formatPkr(session.total_amount) +
      ' (included tax ' + formatPkr(session.tax_amount ?? session.tax ?? 0) + ')';
    slipSessionId.textContent = session.session_id;
    slipReceiptNo.textContent = session.receipt?.receipt_no || `${session.session_id.replace('SE-', '')}-SE`;
    const txTime = session.paid_at || session.receipt?.paid_at || session.receipt?.issued_at || session.start_time;
    const txDate = txTime ? new Date(txTime) : null;
    slipTransactionTime.textContent = txDate && Number.isFinite(txDate.getTime())
      ? txDate.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
      : '--';

    if (session.items && session.items.length > 0) {
      slipItemsList.replaceChildren(...session.items.map(item => {
        const line = document.createElement('p');
        line.textContent = item.quantity + ' x ' + item.name + ' - ' + formatPkr(item.line_total ?? item.total_price) +
          ' (' + Number(((item.tax_rate ?? 0) * 100).toFixed(2)) + '% tax)';
        return line;
      }));
    } else {
      slipItemsList.textContent = 'No item details available.';
    }

    approveExitBtn.disabled = false;
    approveExitBtn.textContent = 'Approve exit';
    paidSlipContainer.classList.remove('hidden');

  } catch (err) {
    turnstileStatusBadge.textContent = 'INVALID RECEIPT';
    turnstileStatusBadge.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider badge-soft-red';
    alertTitle.textContent = 'SECURITY ALERT: VERIFICATION FAILED';
    alertMeta.textContent = err.message || 'Cryptographic HMAC signature invalid or session not found.';
    alertSlipContainer.classList.remove('hidden');
  } finally {
    verifying = false;
  }
}

if (printVerifiedReceiptBtn) {
  printVerifiedReceiptBtn.addEventListener('click', () => window.print());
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

    clearedMeta.textContent = `Session [${activeSession.session_id}] • Cleared at Exit Gate #01 • Officer ${StaffAuth.currentUid}`;

    activeSession = null;
    manualQrInput.value = '';


  } catch (err) {
    alert(`Failed to clear exit: ${err.message}`);
    approveExitBtn.disabled = false;
    approveExitBtn.innerHTML = '<span>Approve Exit & Unlock Turnstile</span>';
  }
});

initGateDashboard(async () => {
  if (html5QrCode?.isScanning) {
    await html5QrCode.stop();
    html5QrCode.clear();
    scannerPlaceholder.classList.remove('hidden');
  }
});
