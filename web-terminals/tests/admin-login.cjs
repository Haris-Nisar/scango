// Run after npm run build with playwright-core and Chromium installed.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');

async function run(browser) {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  let health = 0, attempts = 0, active = 1;
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.host === 'terminal.test') {
      return route.fulfill({ path: path.join(__dirname, '../dist', url.pathname) });
    }
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (req.method() === 'OPTIONS') return route.fulfill({ headers, status: 204 });
    if (url.pathname.endsWith('/health')) {
      if (++health < 3) return route.fulfill({ status: 502, body: 'Service waking up' });
      return route.fulfill({ headers, json: { data: { status: 'healthy' } } });
    }
    if (url.pathname.endsWith('/auth/login')) {
      attempts++;
      if (req.postDataJSON().password === 'wrong') {
        return route.fulfill({ headers, status: 401, json: { message: 'Invalid credentials' } });
      }
      if (attempts === 2) return route.abort('failed');
      return route.fulfill({ headers, json: { data: { token: 'test', user: { role: 'ADMIN', uid: 'test' } } } });
    }
    if (url.pathname.endsWith('/manager/metrics')) {
      if (active === null) return route.abort('failed');
      return route.fulfill({ headers, json: { data: {
        kpis: { active_shoppers: active, awaiting_payment: active }, recent_sessions: [],
      } } });
    }
    return route.fulfill({ headers, json: { data: {} } });
  });
  await page.goto('https://terminal.test/login.html?portal=admin');
  await page.fill('#login-email', 'test@example.com');
  await page.fill('#login-password', 'wrong');
  await page.click('#login-submit-btn');
  await page.waitForSelector('#login-error:visible');
  assert.equal(await page.innerText('#login-error'), 'Invalid credentials');
  assert.equal(attempts, 1);
  await page.fill('#login-password', 'test');
  await page.click('#login-submit-btn');
  await page.waitForURL('**/manager.html');
  assert.equal(attempts, 3);
  await page.waitForFunction(() => document.querySelector('#m-active-detail').textContent.includes('1 awaiting payment'));
  active = null;
  await page.click('#refresh-mgr-btn');
  await page.waitForSelector('#analytics-status:visible');
  assert.equal(await page.innerText('#m-active-shoppers'), '—');
  active = 0;
  await page.click('#refresh-mgr-btn');
  await page.waitForFunction(() => document.querySelector('#m-active-shoppers').textContent === '0');
  assert.deepEqual(errors, []);
  console.log('PASS: server wake-up, bad credentials, network retry, pending payment, failed refresh and zero active sessions');
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
