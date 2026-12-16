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
    assert.equal((await request('/manager/staff/'+staff.id+'/access','admin','PATCH',{role:'ADMIN'})).status,400);
    assert.equal((await request('/manager/staff/'+staff.id+'/access','admin','PATCH',{password:'replacement-password'})).status,200);

    await auth.setCustomUserClaims('manager', { role: 'STORE_MANAGER' });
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
    console.log('PASS: admin access changes, username resolution, and gate dashboard permissions and projection');
  } finally { await new Promise(resolve => server.close(resolve)); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
