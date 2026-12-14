import QRCode from 'qrcode';
import { GuardApi } from './api.js';

const el = id => document.getElementById(id);
const money = n => 'Rs. ' + Number(n ?? 0).toLocaleString('en-PK');
const paid = s => ['PAID', 'EXIT_CLEARED'].includes(s.status);
const pending = s => s.status === 'PENDING_PAYMENT';
const time = value => value ? new Date(value).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}) : 'Unavailable';
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

export function initGateDashboard(stopCamera) {
  let sessions = [];
  let filter = 'all';
  let loading = false;
  el('gate-date').textContent = new Date().toLocaleDateString([], {dateStyle:'long'});

  const gateQrImg = el('gate-counter-qr-img');
  if (gateQrImg) {
    QRCode.toDataURL('SCANGO_GATE:GATE-01', { width: 220, margin: 2 })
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

  function renderCheckInQueue() {
    const queue = el('gate-checkin-queue');
    if (!queue) return;
    const waiting = sessions.filter(s => s.status === 'PAID' && s.gate_status === 'AT_GATE');
    if (!waiting.length) {
      queue.replaceChildren(element('p', 'No customers checked in at the gate yet.'));
      queue.firstChild.className = 'text-slate-400 py-6 text-center';
      return;
    }
    const cards = waiting.map(s => {
      const card = document.createElement('div');
      card.className = 'p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2';

      const top = document.createElement('div');
      top.className = 'flex items-center justify-between gap-2';
      const title = document.createElement('strong');
      title.className = 'font-mono text-slate-900 text-sm';
      title.textContent = `${s.session_id} — ${s.customer_name || 'Customer'}`;
      const total = document.createElement('span');
      total.className = 'font-mono font-bold text-emerald-800';
      total.textContent = `${money(s.total_amount)} (${s.payment_method || 'PAID'})`;
      top.append(title, total);

      const itemsList = document.createElement('ul');
      itemsList.className = 'list-disc pl-5 text-slate-700 space-y-0.5';
      for (const it of s.items || []) {
        const li = document.createElement('li');
        li.textContent = `${it.quantity} x ${it.name} (${money(it.total_price)})`;
        itemsList.append(li);
      }

      const actions = document.createElement('div');
      actions.className = 'flex items-center justify-end gap-2 pt-1';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs';
      clearBtn.textContent = 'Items Packed & Approve Exit';
      clearBtn.onclick = async () => {
        clearBtn.disabled = true;
        clearBtn.textContent = 'Approving...';
        try {
          await GuardApi.clearExit(s.session_id);
          await refresh();
        } catch (err) {
          clearBtn.disabled = false;
          clearBtn.textContent = 'Items Packed & Approve Exit';
          el('gate-status').textContent = 'Could not clear exit: ' + err.message;
        }
      };
      actions.append(clearBtn);

      card.append(top, itemsList, actions);
      return card;
    });
    queue.replaceChildren(...cards);
  }

  function show(view) {
    el('workspace').hidden = view !== 'scan';
    el('gate-dashboard').hidden = view !== 'list';
    el('gate-slip').hidden = view !== 'slip';
    el('dashboard-tab').setAttribute('aria-pressed', String(view !== 'scan'));
    el('scan-tab').setAttribute('aria-pressed', String(view === 'scan'));
  }

  function showSlip(s) {
    const body = el('slip-body');
    const table = document.createElement('table');
    const heading = table.createTHead().insertRow();
    for (const title of ['Product','Qty','Amount','Tax rate']) heading.append(element('th',title));
    const rows = table.createTBody();
    for (const item of s.items || []) {
      const row = rows.insertRow();
      for (const value of [item.name,item.quantity,money(item.total_price),Number(((item.tax_rate ?? 0)*100).toFixed(2))+'%']) row.insertCell().textContent = value;
    }
    body.replaceChildren(element('h3',s.session_id),table,
      element('p','Status: ' + s.status.replaceAll('_',' ')),
      element('p','Amount: ' + money(s.total_amount)),
      element('p','Included tax: ' + money(s.tax_amount)),
      element('p','Time: ' + time(s.paid_at || s.start_time)));
    body.classList.toggle('pending-slip', !paid(s));
    show('slip');
    el('print-slip').focus();
  }

  function renderList() {
    const query = el('gate-search').value.trim().toLowerCase();
    const visible = sessions.filter(s => s.session_id.toLowerCase().includes(query)
      && (filter === 'all' || (filter === 'paid' ? paid(s) : pending(s))));
    const buttons = visible.map(s => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gate-row';
      button.append(element('strong',s.session_id),element('span',time(s.paid_at || s.start_time)),
        element('span',money(s.total_amount)),element('b',s.status.replaceAll('_',' ')));
      button.lastChild.className = paid(s) ? 'paid-status' : 'open-status';
      button.onclick = () => showSlip(s);
      return button;
    });
    el('session-list').replaceChildren(...(buttons.length ? buttons : [element('p','No matching sessions.')]));
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    el('refresh-gate').disabled = true;
    try {
      const [result, statsResult] = await Promise.all([GuardApi.getRecentSessions(), GuardApi.getGateStats()]);
      sessions = result.data;
      const stats = statsResult.data;
      el('active-stat').textContent = stats.active_count;
      el('complete-stat').textContent = stats.completed_today;
      el('pending-stat').textContent = stats.unpaid_count;
      el('duration-stat').textContent = stats.avg_exit_seconds == null ? '—' : stats.avg_exit_seconds + 's';
      el('gate-status').textContent = "Figures cover all of today's sessions. List shows the latest " + sessions.length + '.';
      renderCheckInQueue();
      renderList();
    } catch (error) { el('gate-status').textContent = 'Could not refresh sessions. '+error.message; }
    finally { loading=false; el('refresh-gate').disabled=false; }
  }
  el('scan-tab').onclick = () => { show('scan'); el('start-camera-btn').focus(); };
  el('dashboard-tab').onclick = async () => { try { await stopCamera(); } finally { show('list'); refresh(); } };
  el('close-slip').onclick = () => { show('list'); el('gate-search').focus(); };
  el('print-slip').onclick = () => window.print();
  el('gate-search').oninput = renderList;
  for (const btn of document.querySelectorAll('[data-filter]')) {
    btn.onclick = () => {
      filter = btn.dataset.filter;
      for (const other of document.querySelectorAll('[data-filter]')) other.setAttribute('aria-pressed', String(other===btn));
      renderList();
    };
  }
  el('refresh-gate').onclick = refresh;
  refresh();
  setInterval(() => { if (!document.hidden && !el('gate-dashboard').hidden) refresh(); }, 4000);
}
