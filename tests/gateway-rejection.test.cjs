const test=require('node:test');
const assert=require('node:assert/strict');
const {PaymentStore}=require('../server/payments.cjs');
const {createApp}=require('../server/server.cjs');
test('a definitive invalid-token response does not strand the customer in verification',async t=>{
  const store=new PaymentStore(':memory:');
  const env={PAYMENTS_ENABLED:'true',AUTHORIZENET_WEBHOOK_SIGNATURE_KEY:'ab'.repeat(64),AUTHORIZENET_PUBLIC_CLIENT_KEY:'public'};
  const provider={inspect:async()=>({isTestMode:false,publicClientKey:'public'}),charge:async()=>({messages:{resultCode:'Error',message:[{code:'E00114',text:'Not exposed'}]}})};
  const app=createApp({env,store,provider,catalog:[{id:'a',name:'Product',price:1,stock:10,variants:[]}]});
  await app.preflight();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  t.after(async()=>{app.server.closeAllConnections();await new Promise(r=>app.server.close(r));store.close();});
  const base=`http://127.0.0.1:${app.server.address().port}`;
  const config=await fetch(base+'/api/payments/config');
  const headers={Cookie:config.headers.get('set-cookie').split(';')[0],Origin:'https://chrisora.com','Content-Type':'application/json'};
  const a={firstName:'Test',lastName:'Buyer',address:'1 Test Street',city:'Denver',state:'CO',zip:'80222',country:'US'};
  const o=await (await fetch(base+'/api/payments/orders',{method:'POST',headers,body:JSON.stringify({items:[{productId:'a',qty:1}],email:'test@example.com',shipping:a,billing:a})})).json();
  const response=await fetch(base+'/api/payments/orders/'+o.id+'/pay',{method:'POST',headers,body:JSON.stringify({opaqueData:{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'invalid-nonce-for-test-only'}})});
  const result=await response.json();assert.equal(result.state,'failed');assert.equal(JSON.stringify(result).includes('E00114'),false);
});
