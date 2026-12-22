import QRCode from 'qrcode';
import { GuardApi, usageTier } from './api.js';

const el = id => document.getElementById(id);
const money = n => 'Rs.' + Number(n ?? 0).toLocaleString('en-PK', { maximumFractionDigits: 2 });
const isPaid = s => ['PAID', 'EXIT_CLEARED'].includes(s.status);
const isPending = s => s.status === 'PENDING_PAYMENT' || s.status === 'ACTIVE';
const shortId = id => String(id || '----------');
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
  let filter = 'paid';
  let history = [];
  let arrivals = [];
  let polling = false;
  let approving = false;
  let returnView = 'list';
  const cleared = new Set();
  let selectedSession = null;
  const gateId = 'GATE-01';
  const deferred = new Map();
  const here = row => row.status === 'PAID' && row.gate_status === 'AT_GATE' &&
    row.gate_id === gateId && row.session_id && row.receipt_no;
  const byArrival = (a, b) =>
    (Date.parse(a.gate_checked_in_at) || 0) - (Date.parse(b.gate_checked_in_at) || 0)
    || a.session_id.localeCompare(b.session_id);

  const todayText = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  if (el('gate-date')) el('gate-date').textContent = todayText;
  if (el('items-view-date')) el('items-view-date').textContent = todayText;

  // Draw the QR modules directly, including a four-module white margin.
  const qr = el('gate-counter-qr-img');
  const { modules } = QRCode.create('SCANGO_GATE:' + gateId);
  const size = modules.size + 8;
  qr.setAttribute('viewBox', `0 0 ${size} ${size}`);
  const pixels = document.createElementNS(qr.namespaceURI, 'path');
  const cells = [];
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) cells.push(`M${col + 4} ${row + 4}h1v1h-1z`);
    }
  }
  pixels.setAttribute('d', cells.join(''));
  pixels.setAttribute('fill', 'black');
  qr.replaceChildren(pixels);
  const scanNext = qr.cloneNode(true);
  scanNext.id = 'gate-next-qr';
  el('gate-next-code').prepend(scanNext);

  el('print-gate-qr-btn').onclick = () => window.print();

  function show(view) {
    document.querySelector('.gate-account').open = false;
    document.body.classList.toggle('gate-scan-mode', view === 'qr');
    el('gate-dashboard').hidden = view !== 'list';
    el('gate-qr-view').hidden = view !== 'qr';
    el('gate-items-view').hidden = view !== 'items';
    el('gate-slip').hidden = view !== 'slip';

    el('dashboard-tab').setAttribute('aria-pressed', String(view === 'list' || view === 'items'));
    el('qr-tab').setAttribute('aria-pressed', String(view === 'qr'));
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

    el('items-receipt-info').textContent = [
      s.receipt_no && 'Receipt ' + s.receipt_no,
      s.session_id, s.customer_name, s.status, s.payment_method,
      formatTime(s.paid_at),
      Number(s.tax_amount) > 0 && 'Included tax ' + money(s.tax_amount),
    ].filter(Boolean).join(' / ');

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
    if (approving) return;
    selectedSession = s;
    el('exit-error').hidden = true;
    const paid = isPaid(s);
    const body = el('slip-body');
    body.classList.toggle('unpaid', !paid);

    const W = 40;
    const rule = '-'.repeat(W);
    const bar = '='.repeat(W);
    const center = t => ' '.repeat(Math.max(0, Math.floor((W - t.length) / 2))) + t;
    const pair = (left, right) => left + ' '.repeat(Math.max(1, W - left.length - right.length)) + right;
    const wrap = (text, width) => {
      const out = [];
      let line = '';
      for (const word of String(text || '').split(/\s+/).filter(Boolean)) {
        let w = word;
        while (w.length > width) {
          if (line) { out.push(line); line = ''; }
          const dash = w.lastIndexOf('-', width - 1);
          const cut = dash > 3 ? dash + 1 : width;
          out.push(w.slice(0, cut)); w = w.slice(cut);
        }
        if (!line) line = w;
        else if ((line + ' ' + w).length <= width) line += ' ' + w;
        else { out.push(line); line = w; }
      }
      if (line) out.push(line);
      return out.length ? out : [''];
    };
    const NAME = 23, QTY = 4, PRICE = W - NAME - QTY;
    const itemLines = (s.items || []).flatMap(it => {
      const parts = wrap(it.name, NAME);
      const qty = String(it.quantity).padStart(2, '0').padStart(QTY - 1).padEnd(QTY);
      const first = parts[0].padEnd(NAME) + qty + money(it.total_price).padStart(PRICE);
      return [first, ...parts.slice(1)];
    });
    const lines = [
      bar,
      center('HAPPY MART'),
      bar,
      `Receipt No: ${s.receipt_no || shortId(s.session_id)}`,
      `Date: ${formatDate(s.paid_at || s.start_time)}`,
      'Session ID: ' + s.session_id,
      rule,
      'Product'.padEnd(NAME) + ' Qty'.padEnd(QTY) + 'Price'.padStart(PRICE),
      rule,
      ...itemLines,
      rule,
      ...(Number(s.tax_amount) > 0 ? [pair('Subtotal:', money(s.subtotal)), pair('Tax (included):', money(s.tax_amount))] : []),
      pair('Total Amount:', money(s.total_amount)),
      rule,
      center('Thank You For Shopping!'),
      center('Visit Again'),
      bar,
    ];
    body.replaceChildren(element('pre', lines.join('\n'), 'leading-relaxed m-0'));

    const method = (s.payment_method || '').toLowerCase();
    const statusText = paid
      ? (method === 'cash' ? 'Paid via Cash' : method.includes('card') ? 'Paid via Card' : 'Paid via Wallet')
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
      approveSlipBtn.onclick = event => {
        // A double-click must not approve the next customer as the slip changes.
        if (event.detail <= 1) approveExit(s, approveSlipBtn);
      };
    }

    show('slip');
    window.scrollTo(0, 0);
    updateQueue();
  }

  function updateQueue() {
    const others = arrivals.filter(row => row.session_id !== selectedSession?.session_id);
    const count = others.length + ' waiting';
    if (el('gate-waiting').textContent !== count) el('gate-waiting').textContent = count;
    const next = others.find(row => !deferred.has(row.session_id));
    el('gate-up-next').textContent = next ? 'Next: ' + next.session_id : '';
    el('resume-queue').hidden = !arrivals.length || !!selectedSession;
    el('resume-queue').textContent = 'Review gate scans (' + arrivals.length + ')';
  }

  function advance() {
    updateQueue();
    if (approving || selectedSession) return;
    const next = arrivals.find(row => !deferred.has(row.session_id));
    if (next) showSlip(next);
  }

  function leaveReceipt(view, defer = true) {
    if (approving) return;
    if (defer && selectedSession && here(selectedSession)) {
      deferred.set(selectedSession.session_id, selectedSession.gate_checked_in_at);
    }
    selectedSession = null;
    returnView = view;
    show(view);
    advance();
  }

  async function approveExit(s, btn) {
    if (approving || selectedSession?.session_id !== s.session_id) return;
    approving = true;
    btn.disabled = true;
    btn.textContent = 'Approving...';
    el('exit-error').hidden = true;
    try {
      const { data } = await GuardApi.clearExit(s.session_id, gateId);
      if (data?.session_id !== s.session_id || data.status !== 'EXIT_CLEARED') {
        throw new Error('The server did not confirm this session.');
      }
    } catch (err) {
      approving = false;
      btn.disabled = false;
      btn.textContent = 'Items Packed & Approve Exit';
      el('exit-error').textContent = 'Could not clear exit: ' + err.message;
      el('exit-error').hidden = false;
      return;
    }
    approving = false;
    cleared.add(s.session_id);
    arrivals = arrivals.filter(row => row.session_id !== s.session_id);
    history = [s, ...history.filter(row => row.session_id !== s.session_id)].slice(0, 50);
    mergeList();
    leaveReceipt(returnView, false);
    pollArrivals();
  }

  function mergeList() {
    const ids = new Set(arrivals.map(row => row.session_id));
    sessions = [...arrivals, ...history.filter(row => !ids.has(row.session_id))
      .map(row => cleared.has(row.session_id)
        ? { ...row, status: 'EXIT_CLEARED', gate_status: 'CLEARED' } : row)];
    renderList();
  }

  function renderList() {
    const query = (el('gate-search')?.value || '').trim().toLowerCase();
    const visible = sessions.filter(s => {
      const idMatch = s.session_id.toLowerCase().includes(query) || shortId(s.session_id).toLowerCase().includes(query);
      if (!idMatch) return false;
      if (filter === 'paid') return s.status === 'PAID';
      if (filter === 'cleared') return s.status === 'EXIT_CLEARED';
      return isPending(s);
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
      const methodLabel = (s.payment_method || (paid ? 'Wallet' : 'Pending'))
        .replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
      left.append(
        element('strong', shortId(s.session_id) + (atGate ? '  •  At Gate Counter' : '')),
        element('span', `${methodLabel} • ${count} ${count === 1 ? 'Item' : 'Items'} • ${formatTime(s.paid_at || s.start_time)}`),
      );

      const right = element('div', undefined, 'gate-row-right');
      right.append(
        element('strong', money(s.total_amount)),
        element('b', paid ? (s.status === 'EXIT_CLEARED' ? 'Cleared' : 'Paid') : 'Pending', paid ? 'paid-status' : 'open-status'),
      );

      button.append(left, right);
      button.onclick = () => showSlip(s);
      return button;
    });

    el('session-list').replaceChildren(...(buttons.length ? buttons : [element('p', 'No matching sessions.', 'text-center text-slate-400 py-8')]));
  }

  async function refreshStats() {
    try {
      const { data: stats } = await GuardApi.getGateStats();
      el('active-stat').textContent = stats.active_count ?? 0;
      el('complete-stat').textContent = stats.completed_today ?? 0;
      el('pending-stat').textContent = stats.unpaid_count ?? 0;
      el('duration-stat').textContent = stats.avg_exit_seconds == null ? '\u2014' : stats.avg_exit_seconds + 's';
    } catch {
      for (const id of ['active-stat', 'complete-stat', 'pending-stat', 'duration-stat']) {
        el(id).textContent = '\u2014';
      }
    }
  }

  async function loadExitLog() {
    try {
      const { data } = await GuardApi.getExitLogs();
      el('exit-log-summary').textContent = data.approved_count + ' approved exit(s) | ' + data.alert_count + ' alert(s)';
      el('exit-log-list').replaceChildren(...data.logs.map(log => {
        const row = element('li', undefined, log.verification_result === 'Alert' ? 'exit-log-alert' : 'exit-log-ok');
        row.append(
          element('b', log.verification_result),
          document.createTextNode(' ' + formatTime(log.scanned_at) + ' - ' + shortId(log.session_id) + ' - ' + log.remarks),
        );
        return row;
      }));
    } catch (error) {
      el('exit-log-summary').textContent = error.message || 'Could not load the exit log.';
      el('exit-log-list').replaceChildren();
    }
  }
  el('exit-log').addEventListener('toggle', () => { if (el('exit-log').open) loadExitLog(); });

  const historyInterval = 5 * 60 * 1000;
  let nextHistory = 0;
  let loadingHistory = false;
  async function refreshHistory() {
    if (loadingHistory || Date.now() < nextHistory ||
        ['critical', 'exhausted'].includes(usageTier)) return;
    loadingHistory = true;
    nextHistory = Date.now() + historyInterval;
    try {
      const { data } = await GuardApi.getRecentSessions();
      // History can be cached. Only the live arrivals feed can open a receipt.
      history = data.filter(row => row.gate_status !== 'AT_GATE');
      for (const id of cleared) {
        if (!history.some(row => row.session_id === id && row.status === 'PAID')) cleared.delete(id);
      }
      mergeList();
      el('gate-status').textContent = '';
      el('gate-status').classList.add('sr-only');
    } catch {
      el('gate-status').classList.remove('sr-only');
      el('gate-status').textContent = 'Session history unavailable. Retrying shortly.';
      nextHistory = Date.now() + 60000;
    } finally {
      loadingHistory = false;
    }
  }

  async function pollArrivals() {
    if (polling || document.hidden) return;
    polling = true;
    try {
      const { data } = await GuardApi.getArrivals();
      const fresh = new Map(data.filter(row => here(row) && !cleared.has(row.session_id))
        .map(row => [row.session_id, row]));
      for (const [id, at] of deferred) {
        if (!fresh.has(id) || fresh.get(id).gate_checked_in_at !== at) deferred.delete(id);
      }
      const next = [...fresh.values()].sort(byArrival);
      const changed = JSON.stringify(next) !== JSON.stringify(arrivals);
      if (changed) {
        arrivals = next;
        mergeList();
      }
      el('gate-sync-error').hidden = true;
      if (!approving && selectedSession && here(selectedSession) && !fresh.has(selectedSession.session_id)) {
        // Another guard cleared it or the customer switched gates.
        leaveReceipt(returnView, false);
      } else if (!approving && selectedSession && !here(selectedSession) && fresh.has(selectedSession.session_id)) {
        showSlip(fresh.get(selectedSession.session_id));
      } else {
        if (!selectedSession) advance();
        else if (changed) updateQueue();
      }
    } catch {
      el('gate-sync-error').textContent = 'Gate connection interrupted. Retrying�';
      el('gate-sync-error').hidden = false;
    } finally {
      polling = false;
    }
  }

  el('resume-queue').onclick = () => {
    deferred.clear();
    pollArrivals();
  };
  for (const [tab, view] of [['dashboard-tab', 'list'], ['qr-tab', 'qr']]) {
    el(tab).onclick = async () => {
      if (approving) return;
      const previous = selectedSession;
      try { await stopCamera(); } catch (_) {}
      if (previous !== selectedSession) return;
      leaveReceipt(view);
      pollArrivals();
    };
  }
  if (el('details-tab')) {
    el('details-tab').onclick = () => {
      if (selectedSession) showSlip(selectedSession);
    };
  }
  el('back-from-items-btn').onclick = () => {
    selectedSession = null;
    show('list');
  };
  el('open-details-slip-btn').onclick = () => {
    if (selectedSession) showSlip(selectedSession);
  };
  el('close-slip').onclick = () => {
    leaveReceipt(returnView);
    pollArrivals();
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
  function refresh() {
    if (document.hidden) return;
    pollArrivals();
    refreshHistory();
  }
  refresh();
  document.addEventListener('visibilitychange', refresh);
  refreshStats();
  let lastStats = Date.now();
  setInterval(() => {
    const delay = usageTier === 'normal' ? 15000 : 60000;
    if (!document.hidden && !el('gate-dashboard').hidden &&
        ['normal','reduced'].includes(usageTier) && Date.now() - lastStats >= delay) {
      lastStats = Date.now();
      refreshStats();
    }
  }, 15000);
  setInterval(refresh, 1000);
}
