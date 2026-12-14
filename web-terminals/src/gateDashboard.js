import QRCode from 'qrcode';
import { GuardApi } from './api.js';

const el = id => document.getElementById(id);
const money = n => 'Rs.' + Number(n ?? 0).toLocaleString('en-PK', { maximumFractionDigits: 2 });
const isPaid = s => ['PAID', 'EXIT_CLEARED'].includes(s.status);
const isPending = s => s.status === 'PENDING_PAYMENT' || s.status === 'ACTIVE';
const shortId = id => {
  const m = /^SE-(\d+)-AU$/i.exec(String(id || ''));
  return m ? `${m[1]}-SE` : String(id || '----------');
};
const formatTime = value => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
const formatDate = value => value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

export function initGateDashboard(stopCamera) {
  let sessions = [];
  let filter = 'all';
  let loading = false;
  let selectedSession = null;
  let initialized = false;
  const seenAtGate = new Set();

  const todayText = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  if (el('gate-date')) el('gate-date').textContent = todayText;
  if (el('items-view-date')) el('items-view-date').textContent = todayText;

  // Render Gate Counter QR Code
  const gateQrImg = el('gate-counter-qr-img');
  if (gateQrImg) {
    QRCode.toDataURL('SCANGO_GATE:GATE-01', { width: 240, margin: 2 })
      .then(url => { gateQrImg.src = url; })
      .catch(() => {});
  }
  const printGateQrBtn = el('print-gate-qr-btn');
  if (printGateQrBtn) {
    printGateQrBtn.onclick = () => {
      if (!gateQrImg?.src) return;
      const w = window.open('', '_blank', 'width=420,height=520');
      if (!w) return;
      w.document.write(`<html><body style="font-family:sans-serif;text-align:center;padding:32px;"><h2>Happy Mart — Exit Gate Counter</h2><p>Scan this QR code after payment for packing &amp; verification</p><img src="${gateQrImg.src}" style="width:260px;height:260px;"/><p style="font-family:monospace;font-weight:bold;">SCANGO_GATE:GATE-01</p></body></html>`);
      w.document.close();
      w.print();
    };
  }

  function show(view) {
    el('workspace').hidden = view !== 'scan';
    el('gate-dashboard').hidden = view !== 'list';
    el('gate-qr-view').hidden = view !== 'qr';
    el('gate-items-view').hidden = view !== 'items';
    el('gate-slip').hidden = view !== 'slip';

    el('dashboard-tab').setAttribute('aria-pressed', String(view === 'list' || view === 'items'));
    el('qr-tab').setAttribute('aria-pressed', String(view === 'qr'));
    el('scan-tab').setAttribute('aria-pressed', String(view === 'scan'));
    if (el('details-tab')) {
      el('details-tab').hidden = view !== 'slip' && !selectedSession;
      el('details-tab').setAttribute('aria-pressed', String(view === 'slip'));
    }
    if (el('top-session-id')) {
      el('top-session-id').textContent = selectedSession ? shortId(selectedSession.session_id) : '----------';
    }
  }

  function openItemsView(s) {
    selectedSession = s;
    el('items-session-pill').textContent = shortId(s.session_id);
    el('items-total-pill').textContent = money(s.total_amount);

    const list = el('items-card-list');
    const cards = (s.items || []).map(it => {
      const row = element('div', undefined, 'gate-item-card');
      row.append(
        element('span', it.name),
        element('span', String(it.quantity).padStart(2, '0'), 'text-center'),
        element('span', money(it.total_price), 'text-right'),
      );
      return row;
    });
    list.replaceChildren(...(cards.length ? cards : [element('p', 'No items in this session.', 'text-center text-slate-400 py-6')]));

    const approveBtn = el('approve-exit-from-items-btn');
    if (approveBtn) {
      approveBtn.hidden = s.status !== 'PAID';
      approveBtn.disabled = false;
      approveBtn.textContent = 'Items Packed & Approve Exit';
      approveBtn.onclick = () => approveExit(s, approveBtn);
    }
    show('items');
  }

  function showSlip(s) {
    selectedSession = s;
    const paid = isPaid(s);
    const body = el('slip-body');
    body.classList.toggle('unpaid', !paid);

    const lines = [
      '========================================',
      '               HAPPY MART               ',
      '========================================',
      `Receipt No: ${shortId(s.session_id)}`,
      `Date: ${formatDate(s.paid_at || s.start_time)}`,
      '----------------------------------------',
      'Product                    Qty     Price',
      '----------------------------------------',
      ...(s.items || []).map(it => {
        const name = String(it.name || '').slice(0, 24).padEnd(25, ' ');
        const qty = String(it.quantity).padStart(2, '0').padEnd(5, ' ');
        const price = money(it.total_price).padStart(8, ' ');
        return `${name}${qty}${price}`;
      }),
      '----------------------------------------',
      ...(Number(s.tax_amount) > 0 ? [`Subtotal:     ${money(s.subtotal)}`, `Tax:          ${money(s.tax_amount)}`] : []),
      `Total Amount: ${money(s.total_amount)}`,
      '----------------------------------------',
      '       Thank You For Shopping!          ',
      '              Visit Again               ',
    ];
    body.replaceChildren(element('pre', lines.join('\n'), 'whitespace-pre-wrap leading-relaxed m-0'));

    const method = (s.payment_method || '').toLowerCase();
    const statusText = paid
      ? (method.includes('cash') ? 'Paid via Cash' : method.includes('card') ? 'Paid via Card' : 'Paid via Wallet')
      : 'Unpaid';

    const statusBox = el('slip-status-box');
    const amountBox = el('slip-amount-box');
    const timeBox = el('slip-time-box');
    const printBtn = el('print-slip');

    statusBox.textContent = statusText;
    amountBox.textContent = money(s.total_amount);
    timeBox.textContent = formatTime(s.paid_at || s.start_time);

    statusBox.classList.toggle('unpaid', !paid);
    amountBox.classList.toggle('unpaid', !paid);
    timeBox.classList.toggle('unpaid', !paid);
    printBtn.classList.toggle('unpaid', !paid);

    const approveSlipBtn = el('approve-exit-from-slip-btn');
    if (approveSlipBtn) {
      approveSlipBtn.hidden = s.status !== 'PAID';
      approveSlipBtn.disabled = false;
      approveSlipBtn.textContent = 'Items Packed & Approve Exit';
      approveSlipBtn.onclick = () => approveExit(s, approveSlipBtn);
    }

    show('slip');
  }

  async function approveExit(s, btn) {
    btn.disabled = true;
    btn.textContent = 'Approving...';
    try {
      await GuardApi.clearExit(s.session_id);
      selectedSession = null;
      await refresh();
      show('list');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Items Packed & Approve Exit';
      el('gate-status').textContent = 'Could not clear exit: ' + err.message;
    }
  }

  function renderList() {
    const query = (el('gate-search')?.value || '').trim().toLowerCase();
    const visible = sessions.filter(s => {
      const idMatch = s.session_id.toLowerCase().includes(query) || shortId(s.session_id).toLowerCase().includes(query);
      if (!idMatch) return false;
      if (filter === 'paid') return isPaid(s);
      if (filter === 'pending') return isPending(s);
      return true;
    });

    // Prioritize customers checked in at the Gate Counter QR
    visible.sort((a, b) => {
      const aGate = a.status === 'PAID' && a.gate_status === 'AT_GATE' ? 1 : 0;
      const bGate = b.status === 'PAID' && b.gate_status === 'AT_GATE' ? 1 : 0;
      return bGate - aGate;
    });

    const buttons = visible.map(s => {
      const paid = isPaid(s);
      const atGate = s.status === 'PAID' && s.gate_status === 'AT_GATE';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = atGate ? 'gate-row at-gate-highlight' : 'gate-row';

      const left = element('div', undefined, 'gate-row-left');
      const count = (s.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
      const methodLabel = (s.payment_method || (paid ? 'Wallet' : 'Pending')).replace('_', ' ');
      left.append(
        element('strong', shortId(s.session_id) + (atGate ? '  •  At Gate Counter' : '')),
        element('span', `${methodLabel} • ${count} Items • ${formatTime(s.paid_at || s.start_time)}`),
      );

      const right = element('div', undefined, 'gate-row-right');
      right.append(
        element('strong', money(s.total_amount)),
        element('b', paid ? (s.status === 'EXIT_CLEARED' ? 'Cleared' : 'Paid') : 'Pending', paid ? 'paid-status' : 'open-status'),
      );

      button.append(left, right);
      button.onclick = () => openItemsView(s);
      return button;
    });

    el('session-list').replaceChildren(...(buttons.length ? buttons : [element('p', 'No matching sessions.', 'text-center text-slate-400 py-8')]));
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    try {
      const [result, statsResult] = await Promise.all([GuardApi.getRecentSessions(), GuardApi.getGateStats()]);
      sessions = result.data || [];
      const stats = statsResult.data || {};
      el('active-stat').textContent = stats.active_count ?? 0;
      el('complete-stat').textContent = stats.completed_today ?? 0;
      el('pending-stat').textContent = stats.unpaid_count ?? 0;
      el('duration-stat').textContent = stats.avg_exit_seconds == null ? '—' : stats.avg_exit_seconds + 's';
      el('gate-status').textContent = `Showing ${sessions.length} recent sessions (live updates every 3s).`;
      const newlyArrived = [];
      for (const s of sessions) {
        if (s.status === 'PAID' && s.gate_status === 'AT_GATE') {
          const key = `${s.session_id}:${s.gate_checked_in_at || ''}`;
          if (!seenAtGate.has(key)) {
            seenAtGate.add(key);
            if (initialized) newlyArrived.push(s);
          }
        }
      }
      initialized = true;
      renderList();
      if (newlyArrived.length > 0 && (!el('gate-qr-view').hidden || !el('gate-dashboard').hidden)) {
        openItemsView(newlyArrived[0]);
      }
    } catch (error) {
      el('gate-status').textContent = 'Could not refresh sessions. ' + error.message;
    } finally {
      loading = false;
    }
  }

  el('dashboard-tab').onclick = async () => {
    try { await stopCamera(); } catch (_) {}
    selectedSession = null;
    show('list');
    refresh();
  };
  el('qr-tab').onclick = async () => {
    try { await stopCamera(); } catch (_) {}
    show('qr');
  };
  if (el('details-tab')) {
    el('details-tab').onclick = () => {
      if (selectedSession) showSlip(selectedSession);
    };
  }
  el('scan-tab').onclick = () => {
    show('scan');
    el('start-camera-btn')?.focus();
  };
  el('back-from-items-btn').onclick = () => {
    selectedSession = null;
    show('list');
  };
  el('open-details-slip-btn').onclick = () => {
    if (selectedSession) showSlip(selectedSession);
  };
  el('close-slip').onclick = () => {
    if (selectedSession) openItemsView(selectedSession);
    else show('list');
  };
  el('print-slip').onclick = () => window.print();
  el('gate-search').oninput = renderList;
  for (const btn of document.querySelectorAll('[data-filter]')) {
    btn.onclick = () => {
      filter = btn.dataset.filter;
      for (const other of document.querySelectorAll('[data-filter]')) {
        other.setAttribute('aria-pressed', String(other === btn));
      }
      renderList();
    };
  }
  el('refresh-gate').onclick = refresh;
  refresh();
  setInterval(() => {
    if (!document.hidden && (!el('gate-dashboard').hidden || !el('gate-qr-view').hidden)) refresh();
  }, 3000);
}
