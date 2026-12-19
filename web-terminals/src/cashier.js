import { CashierApi, StaffAuth } from './api.js';

const user = StaffAuth.getUser();
if (!user || user.role !== 'CASHIER') {
  window.location.replace('/index.html');
  throw new Error('Staff sign-in required');
}

const byId = id => document.getElementById(id);
const lookup = byId('search-form');
const input = byId('search-input');
const verify = byId('verify');
const review = byId('review');
const success = byId('success');
const dialog = byId('cash-dialog');
const received = byId('cash-received');
const tender = byId('tender');
const confirm = byId('confirm');
const money = value => 'Rs.' + Number(value).toLocaleString('en-PK', {
  useGrouping: false, maximumFractionDigits: 2,
});
let session;
let submitting = false;

function resetLookup() {
  session = null;
  review.hidden = success.hidden = true;
  lookup.hidden = false;
  lookup.reset();
  verify.disabled = true;
  byId('lookup-error').textContent = '';
  input.focus();
}

input.addEventListener('input', () => {
  verify.disabled = !input.value.trim();
  byId('lookup-error').textContent = '';
});

lookup.addEventListener('submit', async event => {
  event.preventDefault();
  if (verify.disabled) return;
  verify.disabled = true;
  input.readOnly = true;
  verify.textContent = 'Verifying...';
  byId('lookup-error').textContent = '';
  try {
    const res = await CashierApi.lookupSession(input.value.trim());
    const record = res.data?.session || res.data;
    if (!record?.session_id) throw new Error('Session not found.');
    if (record.total_amount == null || !Number.isFinite(Number(record.total_amount))) {
      throw new Error('This session has no payment amount.');
    }
    session = record;
    byId('session-id').value = session.session_id;
    byId('shopper').value = session.customer_name || 'Customer';
    byId('amount').value = money(session.total_amount);
    const created = (record.start_time || record.created_at || record.end_time) && new Date(record.start_time || record.created_at || record.end_time);
    byId('end-time').value = created && Number.isFinite(created.getTime())
      ? created.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
      : 'Not recorded';
    const lines = (record.items || []).map(item => {
      const line = document.createElement('li');
      line.textContent = item.quantity + ' x ' + item.name + ' - ' + money(item.line_total ?? item.total_price ?? item.unit_price * item.quantity);
      return line;
    });
    byId('items').replaceChildren(...lines);
    byId('totals').textContent = 'Subtotal ' + money(session.subtotal ?? session.total_amount) +
      ' | Tax ' + money(session.tax_amount ?? session.tax ?? 0) + ' | Total ' + money(session.total_amount);
    review.querySelector('details').open = false;
    const settled = ['PAID', 'EXIT_CLEARED'].includes(record.status) || record.payment_status === 'PAID';
    byId('paid').disabled = settled || record.status !== 'PENDING_PAYMENT' || !record.is_locked || record.hold?.is_held === true;
    byId('paid').textContent = settled ? 'Already paid' : 'Paid';
    showHold(record, settled);
    lookup.hidden = true;
    review.hidden = false;
    byId('session-id').focus();
  } catch (error) {
    byId('lookup-error').textContent = error.message || 'Session lookup failed.';
  } finally {
    input.readOnly = false;
    verify.disabled = !input.value.trim();
    verify.textContent = 'Verify';
  }
});

function showHold(record, settled) {
  const held = record.hold?.is_held === true;
  byId('hold').hidden = settled;
  byId('hold').textContent = held ? 'Release hold' : 'Hold session';
  byId('hold-note').textContent = held ? 'On hold: ' + (record.hold.reason || 'discrepancy flagged') : '';
}

byId('hold').addEventListener('click', async () => {
  if (!session) return;
  if (session.hold?.is_held) {
    byId('hold').disabled = true;
    try {
      await CashierApi.releaseHold(session.session_id);
      session.hold = { is_held: false };
      byId('paid').disabled = session.status !== 'PENDING_PAYMENT' || !session.is_locked;
      showHold(session, false);
    } catch (error) {
      byId('hold-note').textContent = error.message || 'Could not release the hold.';
    } finally {
      byId('hold').disabled = false;
    }
    return;
  }
  byId('hold-form').reset();
  byId('hold-error').textContent = '';
  byId('hold-dialog').showModal();
  byId('hold-reason').focus();
});
byId('hold-cancel').addEventListener('click', () => byId('hold-dialog').close());
byId('hold-form').addEventListener('submit', async event => {
  event.preventDefault();
  byId('hold-confirm').disabled = true;
  try {
    const reason = byId('hold-reason').value.trim();
    await CashierApi.flagSession(session.session_id, reason);
    session.hold = { is_held: true, reason };
    byId('paid').disabled = true;
    showHold(session, false);
    byId('hold-dialog').close();
  } catch (error) {
    byId('hold-error').textContent = error.message || 'Could not place the hold.';
  } finally {
    byId('hold-confirm').disabled = false;
  }
});

async function loadDailyLog() {
  try {
    const { data } = await CashierApi.getVerifiedPayments();
    byId('log-totals').textContent = data.count + ' payment(s) | Cash ' + money(data.cash_total) + ' | Card ' + money(data.card_total);
    byId('log-list').replaceChildren(...data.payments.map(p => {
      const row = document.createElement('li');
      row.textContent = new Date(p.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
        ' - ' + p.session_id + ' - ' + p.method + ' - ' + money(p.amount);
      return row;
    }));
  } catch (error) {
    byId('log-totals').textContent = error.message || 'Could not load today\'s payments.';
    byId('log-list').replaceChildren();
  }
}
byId('daily-log').addEventListener('toggle', () => { if (byId('daily-log').open) loadDailyLog(); });

function updateChange() {
  const delta = received.valueAsNumber - Number(session.total_amount);
  byId('change').textContent = Number.isFinite(delta)
    ? (delta < 0 ? 'Short by ' : 'Change due ') + money(Math.abs(delta)) : '';
}

byId('paid').addEventListener('click', () => {
  byId('settlement').reset();
  byId('due').textContent = 'Amount due ' + money(session.total_amount);
  received.min = session.total_amount;
  received.value = Number(session.total_amount).toFixed(2);
  byId('payment-error').textContent = '';
  updateChange();
  dialog.showModal();
  received.disabled = false;
  tender.focus();
});

tender.addEventListener('change', () => {
  received.disabled = tender.value === 'PHYSICAL_CARD';
  if (received.disabled) received.value = Number(session.total_amount).toFixed(2);
  updateChange();
});
received.addEventListener('input', updateChange);
byId('cancel').addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', event => { if (submitting) event.preventDefault(); });

byId('settlement').addEventListener('submit', async event => {
  event.preventDefault();
  if (submitting || !session) return;
  submitting = true;
  confirm.disabled = byId('cancel').disabled = true;
  confirm.textContent = 'Confirming...';
  byId('payment-error').textContent = '';
  try {
    await CashierApi.verifyPayment({
      sessionId: session.session_id, cashReceived: received.valueAsNumber,
      paymentMethod: tender.value, cashierUid: user.uid, counterId: 'Counter #01',
    });
    dialog.close();
    review.hidden = true;
    success.hidden = false;
    if (byId('daily-log').open) loadDailyLog();
    byId('success-title').focus();
  } catch (error) {
    byId('payment-error').textContent = error.message || 'Could not confirm payment.';
  } finally {
    submitting = false;
    confirm.disabled = byId('cancel').disabled = false;
    confirm.textContent = 'Confirm payment';
  }
});

byId('another').addEventListener('click', resetLookup);
byId('next').addEventListener('click', resetLookup);
byId('logout').addEventListener('click', () => {
  StaffAuth.clearCredentials();
  window.location.assign('/index.html');
});
