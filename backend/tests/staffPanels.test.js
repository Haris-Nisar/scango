const assert = require('node:assert/strict');
const app = require('../src/app');
const { auth, db } = require('../src/config/firebase');
const { staffLoginEmail } = require('../src/utils/staffLogin');

async function run() {
  assert.equal(process.env.USE_MOCK_DB, 'true');
  assert.equal(process.env.NODE_ENV, 'test');
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
    const request = (path, token, method = 'GET', data) => fetch(base + path, {
      method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
    });
    await auth.setCustomUserClaims('admin', {role:'ADMIN'});
    await auth.setCustomUserClaims('guard', {role:'GATE_GUARD'});
    const create = await request('/manager/staff', 'admin', 'POST',
      {name:'Test Cashier',email:'register.01',password:'test-password',role:'CASHIER'});
    assert.equal(create.status,201);
    const {data:staff} = await create.json();
    assert.equal(staff.username,'register.01');
    assert.equal(staff.email,staffLoginEmail('Register.01'));
    assert.equal((await request('/manager/staff/'+staff.id+'/access','guard','PATCH',{role:'GATE_GUARD'})).status,403);
    assert.equal((await request('/manager/staff/'+staff.id+'/access','admin','PATCH',{role:'GATE_GUARD'})).status,200);
    assert.equal((await auth.getUser(staff.id)).customClaims.role,'GATE_GUARD');
    assert.equal((await request('/manager/staff/'+staff.id+'/access','admin','PATCH',{role:'SUPERUSER'})).status,400);
    assert.equal((await request('/manager/staff/'+staff.id+'/access','admin','PATCH',{password:'replacement-password'})).status,200);

    await auth.setCustomUserClaims('manager', { role: 'ADMIN' });
    const station = { name: 'West counter', location: 'West aisle', type: 'POS' };
    assert.equal((await request('/manager/usage','guard')).status,403);
    const usage = await (await request('/manager/usage','manager')).json();
    assert.equal(usage.data.target,25000);
    assert.equal(usage.data.source,'backend');
    const path = '/manager/stations';
    for (const role of ['admin', 'manager']) {
      const response = await request(path, role, 'POST', { ...station, name: role + ' counter' });
      assert.equal(response.status, 201);
      const { data } = await response.json();
      const listing = await (await request(path, role)).json();
      assert.ok(listing.data.some(row => row.id === data.id && row.name === data.name));
      assert.ok(!listing.data.some(row => row.id === 'gate_01'));
    }
    assert.equal((await request(path, 'guard', 'POST', station)).status, 403);
    assert.equal((await request(path, 'manager', 'POST', { ...station, location: ' ' })).status, 400);

    const sessions = db.collection('shopping_sessions');
    await sessions.doc('s1').set({session_id:'s1',status:'PENDING_PAYMENT',start_time:'2026-01-01',cash_otp:'private',items:[]});
    await sessions.doc('s2').set({session_id:'s2',status:'PAID',start_time:'2026-01-02',receipt:{raw_qr_payload:'private'},items:[]});
    assert.equal((await request('/gate/sessions','customer')).status,403);
    const listing = await request('/gate/sessions','guard');
    assert.equal(listing.status,200);
    const {data:list} = await listing.json();
    assert.deepEqual(list.map(s=>s.session_id),['s2','s1']);
    assert.equal(list.some(s=>'cash_otp' in s || 'receipt' in s),false);
    assert.equal((await request('/gate/arrivals','customer')).status,403);
    assert.deepEqual((await (await request('/gate/arrivals','guard')).json()).data, []);
    await sessions.doc('s2').update({gate_status:'AT_GATE',gate_id:'GATE-01'});
    const arrivals = (await (await request('/gate/arrivals','guard')).json()).data;
    assert.deepEqual(arrivals.map(s=>s.session_id),['s2']);
    assert.equal('receipt' in arrivals[0],false);
    // Ten phones scan one shared station QR while the 50-session history is cached.
    const shoppers = Array.from({ length: 10 }, (_, i) => ({
      session_id: 'SE-' + (100000 + i) + '-AU', customer_uid: 'shopper-' + i,
      status: 'PAID', total_amount: 120 + i, items: [{ name: 'Item ' + i, quantity: 1, line_total: 120 + i }],
      receipt: { receipt_no: 'SLIP-' + i, receipt_token: 'private-' + i },
    }));
    const scan = (s, uid = s.customer_uid) => request('/gate/check-in', uid, 'POST',
      { session_id: s.session_id, gate_qr: 'SCANGO_GATE:GATE-01' });
    await Promise.all(shoppers.map(async s => {
      await auth.setCustomUserClaims(s.customer_uid, { role: 'CUSTOMER' });
      await sessions.doc(s.session_id).set(s);
    }));
    assert.equal((await scan(shoppers[0], shoppers[1].customer_uid)).status, 403);
    await Promise.all(shoppers.map(async s => {
      const res = await scan(s);
      assert.equal(res.status, 200);
      assert.equal((await res.json()).data.session_id, s.session_id);
    }));
    const queue = async () => (await (await request('/gate/arrivals', 'guard')).json()).data;
    const waiting = await queue();
    for (const s of shoppers) {
      const matches = waiting.filter(row => row.session_id === s.session_id);
      assert.equal(matches.length, 1);
      const [row] = matches;
      assert.equal(row.receipt_no, s.receipt.receipt_no);
      assert.equal(row.total_amount, s.total_amount);
      assert.equal(row.items[0].name, s.items[0].name);
      assert.equal(row.gate_id, 'GATE-01');
      assert.equal(row.gate_status, 'AT_GATE');
    }
    const cleared = await request('/gate/clear-exit', 'guard', 'POST', {session_id: shoppers[3].session_id});
    assert.equal(cleared.status, 200);
    assert.deepEqual((await queue()).map(r => r.session_id).sort(),
      waiting.map(r => r.session_id).filter(id => id !== shoppers[3].session_id).sort());
    console.log('PASS: admin access changes, username resolution, and gate dashboard permissions and projection');
  } finally { await new Promise(resolve => server.close(resolve)); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
