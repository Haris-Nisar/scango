// Run after npm run build with playwright-core and Chromium installed.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');

async function run(browser) {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => { errors.push(e); console.error(e.message); });
  await page.addInitScript(() => {
    localStorage.setItem('scango_staff_role', 'GATE_GUARD');
    localStorage.setItem('scango_staff_token', 'test');
  });
  const row = i => ({
    session_id: 'SE-' + (100000 + i) + '-AU', receipt_no: 'REC-' + i,
    gate_status: 'AT_GATE', gate_id: 'GATE-01', status: 'PAID', payment_method: 'CASH',
    gate_checked_in_at: new Date(1700000000000 + i).toISOString(),
    total_amount: 100 + i, items: [{ name: 'Product ' + i, quantity: 1, total_price: 100 + i }],
  });
  let arrivals = [], historyReads = 0, fail = true;
  const approved = [];
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.host === 'terminal.test') {
      return route.fulfill({ path: path.join(__dirname, '../dist', url.pathname) });
    }
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    let data = {};
    if (url.pathname.endsWith('/gate/sessions')) {
      historyReads++;
      data = [row(70), { ...row(71), gate_status: null }];
    } else if (url.pathname.endsWith('/gate/arrivals')) {
      data = [...arrivals, { ...row(80), gate_id: 'GATE-02' }, { ...row(81), status: 'PENDING_PAYMENT' }];
    } else if (url.pathname.endsWith('/gate/clear-exit')) {
      if (fail) {
        fail = false;
        return route.fulfill({ headers, status: 409, json: { message: 'Retry' } });
      }
      const { session_id, gate_id } = req.postDataJSON();
      data = { session_id, status: "EXIT_CLEARED" };
      approved.push([session_id, gate_id]);
      arrivals = arrivals.filter(r => r.session_id !== session_id);
    }
    await route.fulfill({ headers, json: { data } });
  });
  await page.goto('https://terminal.test/guard.html');
  await page.click('#qr-tab');
  await page.waitForSelector('#gate-qr-view');
  const check = async i => {
    await page.waitForFunction(id => document.querySelector('#top-session-id').textContent === id, row(i).session_id);
    assert.ok(await page.isVisible('#gate-slip'));
    const body = await page.innerText('#slip-body');
    for (const field of [row(i).session_id, row(i).receipt_no, 'Product ' + i, 'Rs.' + (100 + i)]) assert.ok(body.includes(field), field);
  };
  arrivals = [row(1)];
  await check(1);
  assert.ok(await page.isVisible('#gate-next-qr'));
  arrivals = Array.from({ length: 10 }, (_, i) => row(10 - i)).concat(row(1));
  await page.waitForFunction(() => document.querySelector('#gate-waiting').textContent === '9 waiting');
  await check(1);
  await page.click('#approve-exit-from-slip-btn');
  await page.waitForSelector('#exit-error');
  await check(1);
  for (let i = 1; i <= 10; i++) {
    await check(i);
    await page.click('#approve-exit-from-slip-btn');
  }
  await page.waitForSelector('#gate-qr-view');
  assert.deepEqual(approved, Array.from({ length: 10 }, (_, i) => [row(i+1).session_id, 'GATE-01']));
  await page.click('#dashboard-tab');
  arrivals = [row(12), row(11)];
  await check(11);
  arrivals = [row(12)];
  await check(12);
  await page.click('#close-slip');
  await page.click('#resume-queue');
  await check(12);
  assert.equal(historyReads, 1);
  assert.deepEqual(errors, []);
  console.log('PASS: QR and dashboard arrivals, 10 receipts in scan order, duplicate, gate and payment filters, approval retry, remote clearance, resume and history separation');
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
