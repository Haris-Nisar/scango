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
      const result = await GuardApi.getRecentSessions();
      sessions = result.data;
      const today = new Date().toDateString();
      const completed = sessions.filter(s => s.cleared_at && new Date(s.cleared_at).toDateString() === today);
      const durations = completed.map(s => s.paid_at ? Date.parse(s.cleared_at)-Date.parse(s.paid_at) : NaN).filter(n => Number.isFinite(n) && n >= 0);
      el('active-stat').textContent = sessions.filter(s => s.status === 'ACTIVE').length;
      el('complete-stat').textContent = completed.length;
      el('pending-stat').textContent = sessions.filter(pending).length;
      el('duration-stat').textContent = durations.length ? Math.round(durations.reduce((a,b)=>a+b,0)/durations.length/1000)+'s' : '—';
      el('gate-status').textContent = 'Showing figures for the latest '+sessions.length+' sessions.';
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
  setInterval(() => { if (!document.hidden && !el('gate-dashboard').hidden) refresh(); }, 15000);
}
