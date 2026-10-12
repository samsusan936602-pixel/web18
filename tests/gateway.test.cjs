const test=require('node:test');
const assert=require('node:assert/strict');
const {gateway}=require('../server/gateway.cjs');
const {quote}=require('../server/payments.cjs');
const catalog=require('../assets/data/products.json');
test('all-product orders preserve merchandise, shipping and tax totals in the gateway request',async()=>{
  const q=quote(catalog.map(p=>({productId:p.id,qty:1})),catalog);let sent;
  const g=gateway({AUTHORIZENET_API_LOGIN_ID:'test',AUTHORIZENET_TRANSACTION_KEY:'test'},async(_url,options)=>{sent=JSON.parse(options.body).createTransactionRequest;return {ok:true,text:async()=>JSON.stringify({messages:{resultCode:'Ok'}})};});
  await g.charge({id:'abc',quote:q,customer:{email:'test@example.com',billing:{},shipping:{}}},{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'test'});
  assert.equal(Math.round(Number(sent.transactionRequest.amount)*100),q.total);
  assert.ok(sent.transactionRequest.lineItems.lineItem.length<=30);
  assert.equal(sent.transactionRequest.lineItems.lineItem.reduce((n,l)=>n+Math.round(Number(l.unitPrice)*100)*Number(l.quantity),0),q.subtotal);
});
