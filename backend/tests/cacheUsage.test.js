const assert = require('node:assert/strict');
const cache = require('../src/utils/readCache');
const usage = require('../src/services/usage.service');
const meter = require('../src/utils/meterFirestore');
const { db, isMockMode } = require('../src/config/firebase');
const products = require('../src/services/product.service');
const taxes = require('../src/services/tax.service');
const manager = require('../src/services/manager.service');
const gate = require('../src/services/gate.service');

async function run() {
  assert.ok(isMockMode);
  const clock = Date.now;
  let now = Date.parse('2026-12-17T10:00:00Z');
  Date.now = () => now;
  try {
    for (const [group, minutes] of Object.entries({
      products:30, categories:60, taxes:30, stations:15, staff:15, analytics:5, recent:5,
    })) {
      let calls = 0;
      const load = () => cache.read(group, () => ++calls, 'test');
      assert.deepEqual(await Promise.all([load(),load()]), [1,1]);
      now += minutes * 60000 - 1;
      assert.equal(await load(),1);
      now++;
      assert.equal(await load(),2);
    }
    await assert.rejects(cache.read('products', async () => { throw Error('offline'); }));
    const pending = cache.read('products', () => 1);
    cache.invalidate('products');
    assert.equal(await pending,1);
    const tax = await taxes.saveRate(null, { name: 'VAT', rate: .05, enabled: true });
    const product = { barcode:'8964000101114', name:'Coffee', category:'Drinks',
      unit_price:10, price:10, stock_quantity:8, tax_rate_id:tax.id };
    await products.createProduct(product);
    const browse = async () => (await products.searchProducts()).products[0];
    assert.equal((await browse()).tax_rate,.05);
    assert.equal((await products.getCategories())[0].category,'Drinks');
    const revision = cache.revision;
    await taxes.saveRate(tax.id,{...tax,rate:.13});
    assert.notEqual(cache.revision,revision);
    assert.equal((await browse()).tax_rate,.13);
    await products.updateProduct(product.barcode,{category:'Beverages'});
    assert.equal((await products.getCategories())[0].category,'Beverages');
    await browse();
    cache.settled([{ barcode: product.barcode, stock_quantity: 3 }]);
    assert.equal((await browse()).stock_quantity, 3);
    await db.collection('products').doc(product.barcode).update({price:22,stock_quantity:1});
    assert.equal((await browse()).price,10);
    const live = await products.getProductByBarcode(product.barcode);
    assert.equal(live.price,22);
    assert.equal(live.stock_quantity,1);
    await products.deleteProduct(product.barcode);
    assert.equal(await browse(),undefined);
    assert.deepEqual(await manager.getStations(),[]);
    const st = await manager.createStation({name:'North',type:'GATE',location:'Front'});
    assert.equal((await manager.getStations())[0].id, st.id);
    await manager.toggleStation({stationId:st.id,enabled:false});
    assert.equal((await manager.getStations())[0].enabled,false);
    assert.deepEqual(await gate.recentSessions(),[]);
    await db.collection('shopping_sessions').doc('arrival').set({status:'PAID',gate_status:'AT_GATE'});
    assert.equal((await gate.recentSessions({arrivalsOnly:true}))[0].session_id,'arrival');

    const counters = {day:'test', since:123, modules:{other:0}, reads:0, writes:0};
    await usage.checkpoint(counters,db);
    await usage.checkpoint(counters,db);
    assert.equal(counters.writes,1);
    assert.equal(counters.reads,1);
    const tracked = meter(db);
    await usage.context.run('cashier', async () => {
      const ref = tracked.collection('sample').doc('one');
      await ref.set({x:1});
      await tracked.runTransaction(async tx => {
        assert.ok((await tx.get(ref)).exists);
        tx.update(ref,{x:2});
      });
      await tracked.collection('sample').where('x','==',2).get();
      await assert.rejects(tracked.runTransaction(async tx => {
        tx.set(ref,{}); throw Error('rollback');
      }));
    });
    assert.equal(usage.report().writes,2);
    assert.equal(usage.report().modules.cashier,2);
    assert.equal(usage.report().target,25000);
    for (const [reads,tier] of [[29997,'normal'],[1,'reduced'],[10000,'restricted'],[5000,'critical']]) {
      usage.count(reads);
      assert.equal(usage.report().tier,tier);
    }
    const allowed = path => {
      let ok = false;
      usage.middleware({method:'GET',path},{set(){},status(){return this;},json(){}},()=>{ok=true;});
      return ok;
    };
    assert.equal(allowed('/gate/sessions'),false);
    assert.equal(allowed('/manager/audit-logs'),false);
    assert.equal(allowed('/manager/security-alerts/summary'),false);
    for (const path of ['/gate/arrivals','/manager/usage','/payments/status','/checkout/validate']) assert.ok(allowed(path));
    now = Date.parse('2026-12-18T08:00:00Z');
    assert.equal(usage.report().reads,0);
    assert.equal(usage.dayStart(Date.parse('2026-07-01T15:00Z')),Date.parse('2026-07-01T07:00Z'));
    usage.count(0,18000);
    assert.equal(usage.report().tier,'critical');
    console.log('PASS: TTLs, mutation invalidation, live prices and arrivals, usage tiers and reset');
  } finally { Date.now = clock; }
}
run().catch(e=>{ console.error(e); process.exitCode=1; });
