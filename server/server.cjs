'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomBytes}=require('node:crypto');
const {InputError,address,quote,verifySignature,PaymentStore}=require('./payments.cjs');
const {gateway}=require('./gateway.cjs');
const hash=v=>createHash('sha256').update(v).digest('hex');
const COOKIE='__Host-chrisora_checkout';
const publicOrder=o=>({id:o.id,state:o.state,expires:o.expires,quote:o.quote});
function createApp({env=process.env,store,provider,catalog}) {
  const allowed=new Set((env.PAYMENT_ORIGINS||'https://chrisora.com,https://scan.chrisora.com').split(','));
  const limits=new Map(); let enabled=false;
  async function preflight(){
    enabled=false;
    if(env.PAYMENTS_ENABLED!=='true') return;
    if(!/^[a-f\d]{128}$/i.test(env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY||'')) throw new Error('Signature key required');
    const details=await provider.inspect();
    if(details.publicClientKey!==env.AUTHORIZENET_PUBLIC_CLIENT_KEY || (env.PAYMENT_ENV!=='sandbox' && details.isTestMode!==false)) throw new Error('Merchant configuration requires review');
    enabled=true;
  }
  function reply(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
  async function read(req){
    const chunks=[];let size=0; for await (const chunk of req){size+=chunk.length;if(size>16384)throw new InputError('request');chunks.push(chunk);}return Buffer.concat(chunks);
  }
  const server=http.createServer(async(req,res)=>{
    try {
      const url=new URL(req.url,'http://localhost');
      if(req.method==='GET'&&url.pathname==='/api/health')return reply(res,200,{ok:true,paymentsEnabled:enabled});
      if(!url.pathname.startsWith('/api/payments/'))return reply(res,404,{error:'Not found'});
      if(req.method==='POST'&&url.pathname==='/api/payments/webhook'){
        const raw=await read(req);
        if(!verifySignature(raw,req.headers['x-anet-signature'],env.AUTHORIZENET_WEBHOOK_SIGNATURE_KEY))return reply(res,401,{error:'Invalid signature'});
        store.enqueue(JSON.parse(raw.toString('utf8')));return reply(res,200,{received:true});
      }
      const cookie=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
      let session=/^[a-f0-9]{64}$/.test(cookie||'')?cookie:null;
      if(!session){session=randomBytes(32).toString('hex');res.setHeader('Set-Cookie',`${COOKIE}=${session}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400`);}
      const owner=hash(session);
      if(req.method==='GET'&&url.pathname==='/api/payments/config')return reply(res,200,{enabled,login:enabled?env.AUTHORIZENET_API_LOGIN_ID:undefined,clientKey:enabled?env.AUTHORIZENET_PUBLIC_CLIENT_KEY:undefined,sandbox:env.PAYMENT_ENV==='sandbox'});
      if(req.method==='GET'&&url.pathname==='/api/payments/current'){
        const latest=store.latest(owner);return reply(res,200,{order:latest?publicOrder(store.get(latest.id)):null});
      }
      const status=url.pathname.match(/^\/api\/payments\/orders\/([a-f0-9]{20})$/);
      if(req.method==='GET'&&status){const order=store.get(status[1]);return order?.owner===owner?reply(res,200,publicOrder(order)):reply(res,404,{error:'Order not found'});}
      if(req.method!=='POST')return reply(res,404,{error:'Not found'});
      if(!allowed.has(req.headers.origin))return reply(res,403,{error:'Please reload checkout.'});
      if(!String(req.headers['content-type']).startsWith('application/json'))return reply(res,415,{error:'Invalid request'});
      // Nginx also rate-limits by client address; this limiter is per checkout session.
      const now=Date.now(),limit=limits.get(owner)||{start:now,n:0};
      if(now-limit.start>60000){limit.n=0;limit.start=now;}
      limit.n++;limits.set(owner,limit);if(limits.size>10000)for(const [key,v]of limits)if(now-v.start>60000)limits.delete(key);
      if(limit.n>15)return reply(res,429,{error:'Too many requests. Please wait a minute.'});
      if(!enabled)return reply(res,503,{error:'Online payment is temporarily unavailable. Contact support@chrisora.com.'});
      const b=JSON.parse((await read(req)).toString('utf8'));
      if(url.pathname==='/api/payments/orders'){
        if(!b||Object.keys(b).some(k=>!['items','email','shipping','billing'].includes(k)))throw new InputError('request');
        const q=quote(b.items,catalog),shipping=address(b.shipping,'shipping'),billing=address(b.billing,'billing');
        if(typeof b.email!=='string'||b.email.length>255||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email))throw new InputError('email');
        const active=store.active(owner);if(active)return reply(res,409,{error:'An order is already being verified. Do not pay again.',order:publicOrder(store.get(active.id))});
        return reply(res,201,publicOrder(store.create(owner,q,{email:b.email,shipping,billing})));
      }
      const pay=url.pathname.match(/^\/api\/payments\/orders\/([a-f0-9]{20})\/pay$/);
      if(pay){
        if(!b||Object.keys(b).some(k=>k!=='opaqueData')||!b.opaqueData||Object.keys(b.opaqueData).some(k=>!['dataDescriptor','dataValue'].includes(k))||b.opaqueData.dataDescriptor!=='COMMON.ACCEPT.INAPP.PAYMENT'||typeof b.opaqueData.dataValue!=='string'||b.opaqueData.dataValue.length>4096||b.opaqueData.dataValue.length<20)throw new InputError('payment');
        const order=store.get(pay[1]);if(order?.owner!==owner)return reply(res,404,{error:'Order not found'});
        if(!store.claim(order.id,owner))return reply(res,409,{error:'This payment attempt is already used or expired.',order:publicOrder(store.get(order.id))});
        try {
          const result=await provider.charge(order,b.opaqueData),t=result.transactionResponse;
          const transId=/^[1-9]\d{0,29}$/.test(t?.transId||'')?t.transId:null;
          if(transId){store.status(order.id,String(t.responseCode)==='4'?'held':'verifying',transId,t.responseCode);try{store.confirm(order.id,await provider.details(transId));}catch{/* Persist pending; background reconciliation will retry verification only. */}}
          else if(String(t?.responseCode)==='2')store.status(order.id,'declined',null,2);
          else if(String(t?.responseCode)==='3'&&Array.isArray(t.errors)&&!t.errors.some(e=>String(e.errorCode)==='11'))store.status(order.id,'failed',null,3);
          else if(!t&&result.messages?.resultCode==='Error'&&result.messages.message?.some(m=>['E00002','E00003','E00004','E00005','E00006','E00007','E00008','E00009','E00010','E00011','E00013','E00014','E00015','E00016','E00113','E00114','E00115','E00116','E00117'].includes(m.code)))store.status(order.id,'failed',null,3);
          // Unknown/error/duplicate responses remain verifying to avoid a second charge.
        } catch { /* Timeout may occur after a charge. Never automatically repeat it. */ }
        return reply(res,200,publicOrder(store.get(order.id)));
      }
      return reply(res,404,{error:'Not found'});
    }catch(err){return reply(res,err instanceof InputError?422:400,{error:err instanceof InputError?'Please check the indicated field.':'Unable to process this request.',field:err instanceof InputError?err.field:undefined});}
  });
  server.requestTimeout=30000;server.headersTimeout=15000;
  let working=false;
  async function reconcile(){
    if(working||!enabled)return;working=true;
    try {
      const events=store.db.prepare('SELECT * FROM events WHERE done=0 AND next_try<=? LIMIT 10').all(Date.now());
      for(const e of events){
        try {
          const t=await provider.details(e.transaction_id);
          const linked=store.db.prepare('SELECT id FROM orders WHERE transaction_id=?').get(String(t.transId));
          const order=store.get(t.order?.invoiceNumber||linked?.id||'');
          if(e.event_type==='net.authorize.payment.refund.created')store.refund(t);
          else if(order)store.confirm(order.id,t);
          store.db.prepare('UPDATE events SET done=1 WHERE id=?').run(e.id);
        }catch {store.db.prepare('UPDATE events SET attempts=attempts+1,next_try=? WHERE id=?').run(Date.now()+Math.min(3600000,30000*2**Math.min(e.attempts,7)),e.id);}
      }
      const pending=store.db.prepare("SELECT o.id,o.transaction_id FROM orders o LEFT JOIN reconciliation_checks c ON c.id=o.id WHERE o.transaction_id IS NOT NULL AND o.state IN ('verifying','held','capturedPendingSettlement','authorizedPendingCapture') AND COALESCE(c.next_try,0)<=? ORDER BY COALESCE(c.next_try,0),o.created LIMIT 20").all(Date.now());
      for(const o of pending){
        store.db.prepare('INSERT INTO reconciliation_checks VALUES(?,?) ON CONFLICT(id) DO UPDATE SET next_try=excluded.next_try').run(o.id,Date.now()+60000);
        try{store.confirm(o.id,await provider.details(o.transaction_id));}catch{}
      }
      for(const r of store.db.prepare("SELECT id FROM refunds WHERE state='refundPendingSettlement' LIMIT 20").all()){try{store.refund(await provider.details(r.id));}catch{}}
    }finally{working=false;}
  }
  return {server,preflight,reconcile};
}
if(require.main===module){
  process.umask(0o077);
  const data=process.env.PAYMENT_DATA_DIR||'/var/lib/chrisora-payments';fs.mkdirSync(data,{recursive:true,mode:0o700});
  const store=new PaymentStore(path.join(data,'orders.sqlite'),process.env.PAYMENT_EVENT_LOG_PATH||path.join(data,'payment-events.ndjson'));
  const catalog=JSON.parse(fs.readFileSync(process.env.PAYMENT_CATALOG||path.join(__dirname,'../assets/data/products.json'),'utf8'));
  const app=createApp({store,catalog,provider:gateway()});
  app.preflight().then(()=>{
    app.server.listen(Number(process.env.PORT||4200),'127.0.0.1');
    const timer=setInterval(()=>app.reconcile().catch(()=>{}),30000);timer.unref();
    // Allow an in-flight charge/verification request to finish during deployment.
    process.on('SIGTERM',()=>{clearInterval(timer);app.server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),60000).unref();});
  }).catch(()=>{process.stderr.write('Payment configuration check failed; service not started.\n');process.exitCode=1;});
}
module.exports={createApp};
