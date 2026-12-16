import { ManagerApi } from './api.js';

const labels = {
  mobile: 'Mobile application', gate: 'Gate terminal', cashier: 'Cashier terminal',
  manager: 'Store manager', products: 'Products and inventory', other: 'Other operations',
};
const levels = {
  normal: ['Normal', '#166534'],
  reduced: ['Slower background updates', '#854d0e'],
  restricted: ['Reports paused', '#9a3412'],
  critical: ['Checkout and exits prioritized', '#991b1b'],
  exhausted: ['Database quota reached', '#991b1b'],
};
const el = id => document.getElementById('usage-' + id);
const number = n => n.toLocaleString('en-US');
const timestamp = n => new Date(n).toLocaleString();

function meter(label, value, max) {
  const row = document.createElement('label');
  const ratio = value / max;
  const bar = document.createElement('progress');
  bar.max = max;
  bar.value = value;
  bar.className = 'block w-full h-3 mt-1';
  bar.style.accentColor = ratio >= .9 ? '#991b1b' : ratio >= .8 ? '#9a3412'
    : ratio >= .6 ? '#854d0e' : 'var(--brand)';
  row.className = 'text-sm';
  row.append(label + ' · ' + number(value) + ' / ' + number(max) +
    ' (' + (ratio * 100).toFixed(1) + '%)', bar);
  return row;
}

export async function loadUsage() {
  try {
    const { data } = await ManagerApi.getUsage();
    const { tier, targets, modules, limits } = data;
    const cloud = data.source === 'monitoring';
    el('tier').textContent = !cloud && tier === 'normal' ? 'Partial data' : levels[tier][0];
    el('tier').style.color = !cloud && tier === 'normal' ? '#52647b' : levels[tier][1];
    el('source').textContent = (cloud
      ? 'Cloud Monitoring · Checked ' + timestamp(data.cloudAt) + '. Counts may be delayed.'
      : 'Backend estimate since ' + timestamp(data.since) + '. Project totals unavailable' +
        (data.monitoringError === 'billing' ? ' (Monitoring requires billing).' : data.monitoringError === 'permission' ? ' (Monitoring access denied).' : '.')) +
      (data.checkpoint === 'failed' ? ' Daily checkpoint unavailable.' : '') +
      ' Daily limits reset around midnight Pacific time.';
    el('totals').replaceChildren(meter('Document reads', data.reads, limits.reads),
      meter('Document writes', data.writes, limits.writes));
    el('budget').textContent = 'Daily read target · ' + number(data.target) +
      ' · Reserve ' + number(limits.reads - data.target);
    el('scope').textContent = 'API estimates by route since ' + timestamp(data.since) +
      '. Estimates exclude direct Firebase reads and may miss activity between checkpoints.';
    el('modules').replaceChildren(...Object.keys(targets).map(key =>
      meter(labels[key], modules[key], targets[key])));
    return tier;
  } catch {
    el('source').textContent = 'Usage unavailable. Select Refresh data to retry.';
    el('tier').textContent = '';
    el('totals').replaceChildren();
    el('modules').replaceChildren();
    el('scope').textContent = '';
    return 'unknown';
  }
}
