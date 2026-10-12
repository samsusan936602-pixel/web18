const test=require('node:test');
const assert=require('node:assert/strict');
const {createHmac}=require('node:crypto');
const {PaymentStore}=require('../server/payments.cjs');
const {createApp}=require('../server/server.cjs');
const key='ab'.repeat(64);
const validAddress={firstName:'Test',lastName:'Buyer',address:'1 Test St',city:'Denver',state:'CO',zip:'80222',country:'US'};
const checkout={email:'buyer@example.com',shipping:validAddress,billing:validAddress,items:[{productId:'a',qty:1}]};
async function setup(t,{timeout=false}={}){
  const store=new PaymentStore(':memory:');let charges=0,saved;
  const provider={inspect:async()=>({publicClientKey:'public',isTestMode:false}),charge:async(order,opaque)=>{charges++;saved=order;if(timeout)throw new Error('timeout');return {transactionResponse:{responseCode:'1',transId:'123'}};},details:async()=>({transId:'123',order:{invoiceNumber:saved.id},authAmount:(saved.quote.total/100).toFixed(2),transactionStatus:'capturedPendingSettlement',responseCode:1})};
  const app=createApp({store,provider,catalog:[{id:'a',name:'Scissors',price:29.99,stock:10,variants:[]}],env:{PAYMENTS_ENABLED:'true',AUTHORIZENET_WEBHOOK_SIGNATURE_KEY:key,AUTHORIZENET_PUBLIC_CLIENT_KEY:'public',AUTHORIZENET_API_LOGIN_ID:'login'}});
  await app.preflight();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  t.after(async()=>{app.server.closeAllConnections();await new Promise(r=>app.server.close(r));store.close();});
  const base=`http://127.0.0.1:${app.server.address().port}`;
  const initial=await fetch(base+'/api/payments/config'), cookie=initial.headers.get('set-cookie').split(';')[0];
  const req=(route,body,extra={})=>fetch(base+route,{method:body===undefined?'GET':'POST',headers:{Cookie:cookie,Origin:'https://chrisora.com','Content-Type':'application/json',...extra},body:body===undefined?undefined:JSON.stringify(body)});
  return {store,app,base,req,provider,charges:()=>charges};
}
test('HTTP enforces ownership, origin, price authority and one-time charge under concurrent submissions',async t=>{
  const s=await setup(t);
  assert.equal((await s.req('/api/payments/orders',checkout,{Origin:'https://evil.example'})).status,403);
  assert.equal((await s.req('/api/payments/orders',{...checkout,cardNumber:'forbidden'})).status,422);
  const made=await s.req('/api/payments/orders',checkout);assert.equal(made.status,201);const o=await made.json();
  assert.equal(o.quote.total,3885);
  assert.equal((await fetch(s.base+'/api/payments/orders/'+o.id)).status,404);
  const token={opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'test-nonce-not-real-00000'}};
  const results=await Promise.all([s.req(`/api/payments/orders/${o.id}/pay`,token),s.req(`/api/payments/orders/${o.id}/pay`,token)]);
  assert.equal(s.charges(),1);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  assert.equal((await (await s.req('/api/payments/orders/'+o.id)).json()).state,'capturedPendingSettlement');
  assert.equal(JSON.stringify(s.store.get(o.id)).includes(token.opaqueData.dataValue),false);
});
test('charge timeout stays unresolved and cannot be resubmitted after application request failure',async t=>{
  const s=await setup(t,{timeout:true}),o=await (await s.req('/api/payments/orders',checkout)).json();
  const token={opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'test-nonce-not-real-00000'}};
  await s.req(`/api/payments/orders/${o.id}/pay`,token);
  assert.equal(s.store.get(o.id).state,'verifying');
  assert.equal((await s.req(`/api/payments/orders/${o.id}/pay`,token)).status,409);
  assert.equal((await s.req('/api/payments/orders',checkout)).status,409);assert.equal(s.charges(),1);
});
test('webhook rejects forged signatures, persists only selected fields, deduplicates events',async t=>{
  const s=await setup(t);
  const event={notificationId:'test-notification',eventType:'net.authorize.payment.authcapture.created',payload:{id:'123',ignored:'never persist'}};
  assert.equal((await s.req('/api/payments/webhook',event)).status,401);
  const signature='sha512='+createHmac('sha512',key).update(JSON.stringify(event)).digest('hex');
  for(let i=0;i<2;i++)assert.equal((await s.req('/api/payments/webhook',event,{'X-ANET-Signature':signature})).status,200);
  const rows=s.store.db.prepare('SELECT * FROM events').all();assert.equal(rows.length,1);assert.equal(JSON.stringify(rows).includes('never persist'),false);
});
test('signed webhook drives the same order status returned to the payment dialog',async t=>{
  const s=await setup(t),o=await (await s.req('/api/payments/orders',checkout)).json();
  s.store.claim(o.id,s.store.get(o.id).owner);s.store.status(o.id,'held','123',4);
  s.provider.details=async()=>({transId:'123',order:{invoiceNumber:o.id},authAmount:(o.quote.total/100).toFixed(2),transactionStatus:'capturedPendingSettlement',responseCode:1});
  const event={notificationId:'approval',eventType:'net.authorize.payment.fraud.approved',payload:{id:'123'}};
  const signature='sha512='+createHmac('sha512',key).update(JSON.stringify(event)).digest('hex');
  assert.equal((await s.req('/api/payments/webhook',event,{'X-ANET-Signature':signature})).status,200);
  await s.app.reconcile();
  assert.equal((await (await s.req('/api/payments/orders/'+o.id)).json()).state,'capturedPendingSettlement');
  assert.equal(s.store.db.prepare('SELECT done FROM events WHERE id=?').get('approval').done,1);
});
test('unresolved older transactions do not starve later orders during reconciliation',async t=>{
  const s=await setup(t),seen=[];
  for(let i=1;i<=25;i++){
    const o=s.store.create('customer'+i,{lines:[],total:100,currency:'USD'},{});
    s.store.status(o.id,'verifying',String(i));
  }
  s.provider.details=async id=>{seen.push(id);throw new Error('not available yet');};
  await s.app.reconcile();await s.app.reconcile();
  assert.equal(new Set(seen).size,25);
});
