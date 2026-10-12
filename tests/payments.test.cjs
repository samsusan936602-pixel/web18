const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { quote, address, verifySignature, PaymentStore } = require('../server/payments.cjs');
const catalog = [{id:'a',name:'Scissors',price:29.99,stock:10,variants:[]}];
test('quantities above 20 remain purchasable when catalog stock permits them',()=>{
  assert.equal(quote([{productId:'a',qty:21}],[{...catalog[0],stock:30}]).lines[0].qty,21);
});
test('quick add selects the same default product options as the product detail page',()=>{
  const p={...catalog[0],variants:[{name:'Color',options:['Gold','Silver']}]};
  assert.deepEqual(quote([{productId:'a',qty:1}], [p]).lines[0].variant,{Color:'Gold'});
  assert.deepEqual(quote([{productId:'a',qty:1,variant:{Color:'Silver'}}], [p]).lines[0].variant,{Color:'Silver'});
});
test('expired claims persist an explicit expired state for the dialog',()=>{
  const store=new PaymentStore(':memory:'),o=store.create('owner',quote([{productId:'a',qty:1}],catalog),{},1000);
  assert.equal(store.claim(o.id,'owner',901001),false);
  assert.equal(store.get(o.id).state,'expired');store.close();
});
test('gateway field lengths are validated before payment; input case is normalized',()=>{
  const a={firstName:'Test',lastName:'Buyer',address:'1 Test St',city:'Denver',state:'co',zip:'80222',country:'us'};
  assert.equal(address(a,'shipping').state,'CO');
  assert.throws(()=>address({...a,city:'x'.repeat(41)},'shipping'),/shipping.city/);
});
test('every catalog product is stocked and can be quoted with valid default variants',()=>{
  const products=require('../assets/data/products.json');assert.equal(products.length,99);
  for(const p of products){assert.ok(p.stock>0,p.id);const variant=Object.fromEntries((p.variants||[]).map(v=>[v.name,v.options[0]]));assert.ok(quote([{productId:p.id,qty:1,variant}],products).total>0,p.id);}
});
test('server prices override browser prices; duplicate lines cannot bypass quantity limits', () => {
  const q=quote([{productId:'a',qty:2,price:0.01}],catalog);
  assert.equal(q.subtotal,5998); assert.equal(q.shipping,799); assert.equal(q.tax,174); assert.equal(q.total,6971);
  assert.throws(()=>quote([{productId:'a',qty:6},{productId:'a',qty:6}],catalog));
  for(const qty of [-1,0,1.5,'2',Infinity]) assert.throws(()=>quote([{productId:'a',qty}],catalog));
  assert.throws(()=>quote([{productId:'missing',qty:1}],catalog));
});
test('US address errors are field-specific and foreign shipping is rejected', () => {
  const valid={firstName:'Test',lastName:'Buyer',address:'1 Test St',city:'Denver',state:'CO',zip:'80222',country:'US'};
  assert.equal(address(valid,'shipping').country,'US');
  assert.throws(()=>address({...valid,state:'Colorado'},'shipping'),/shipping.state/);
  assert.throws(()=>address({...valid,zip:'abc'},'billing'),/billing.zip/);
  assert.throws(()=>address({...valid,country:'CA'},'shipping'),/shipping.country/);
});
test('webhook authenticates raw bytes with signature-key text and constant-time comparison', () => {
  const key='ab'.repeat(64), raw=Buffer.from('{"test":1}');
  const signature='sha512='+createHmac('sha512',key).update(raw).digest('hex');
  assert.equal(verifySignature(raw,signature,key),true);
  assert.equal(verifySignature(Buffer.from('{ "test":1}'),signature,key),false);
  assert.equal(verifySignature(raw,'sha512=bad',key),false);
});
test('payment attempt is single-use even after timeout; owner and amount are checked', () => {
  const store=new PaymentStore(':memory:');
  const q=quote([{productId:'a',qty:1}],catalog);
  const order=store.create('owner',q,{},1000);
  assert.equal(store.claim(order.id,'other',1001),false);
  assert.equal(store.claim(order.id,'owner',1001),true);
  assert.equal(store.claim(order.id,'owner',1001),false);
  assert.equal(store.get(order.id).state,'verifying');
  assert.throws(()=>store.confirm(order.id,{transId:'123',order:{invoiceNumber:order.id},authAmount:'0.01',transactionStatus:'capturedPendingSettlement',responseCode:1}));
  store.confirm(order.id,{transId:'123',order:{invoiceNumber:order.id},authAmount:(q.total/100).toFixed(2),transactionStatus:'capturedPendingSettlement',responseCode:1});
  assert.equal(store.get(order.id).state,'capturedPendingSettlement');
  const stale=store.create('owner',q,{},1000);
  assert.equal(store.claim(stale.id,'owner',1000+16*60*1000),false);
  store.close();
});
test('refunds are matched to their original transaction and are idempotent',()=>{
  const store=new PaymentStore(':memory:'),q=quote([{productId:'a',qty:1}],catalog),o=store.create('owner',q,{});
  store.status(o.id,'settled','123',1);
  const refund={transId:'456',refTransId:'123',authAmount:(q.total/100).toFixed(2),transactionStatus:'refundPendingSettlement'};
  store.refund(refund);assert.equal(store.get(o.id).state,'refund_pending');
  store.refund({...refund,transactionStatus:'refundSettledSuccessfully'});
  store.refund({...refund,transactionStatus:'refundSettledSuccessfully'});
  assert.equal(store.get(o.id).state,'refunded');assert.equal(store.db.prepare('SELECT count(*) n FROM refunds').get().n,1);store.close();
});
