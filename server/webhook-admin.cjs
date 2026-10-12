'use strict';
const fs=require('node:fs');
const root='https://api.authorize.net/rest/v1';
const auth='Basic '+Buffer.from(process.env.AUTHORIZENET_API_LOGIN_ID+':'+process.env.AUTHORIZENET_TRANSACTION_KEY).toString('base64');
async function request(url,method='GET',body){
  const r=await fetch(root+url,{method,headers:{Authorization:auth,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new Error('Webhook management HTTP '+r.status+' ('+method+')');
  const text=await r.text();return text?JSON.parse(text):{};
}
(async()=>{
  const target='https://chrisora.com/api/payments/webhook';
  const events=['net.authorize.payment.authcapture.created','net.authorize.payment.void.created','net.authorize.payment.refund.created','net.authorize.payment.fraud.held','net.authorize.payment.fraud.approved','net.authorize.payment.fraud.declined'];
  const hooks=await request('/webhooks');
  let hook=hooks.find(h=>h.url===target);
  if(!hook)hook=await request('/webhooks','POST',{name:'CHRISORA payments',url:target,status:'inactive',eventTypes:events});
  if(process.argv[2]==='ping'){
    if(hook.status!=='inactive')throw new Error('Test requires inactive webhook');
    const ping=await request('/webhooks/'+hook.webhookId+'/pings','POST');
    process.stdout.write(JSON.stringify({action:'ping',status:ping.status||ping.deliveryStatus||null,responseStatus:ping.response?.status||null,responseCode:ping.response?.statusCode||null,fields:Object.keys(ping)})+'\n');
  }else if(process.argv[2]==='activate'){
    hook=await request('/webhooks/'+hook.webhookId,'PUT',{name:'CHRISORA payments',url:target,status:'active',eventTypes:events});
    process.stdout.write(JSON.stringify({active:hook.status==='active',eventCount:hook.eventTypes?.length})+'\n');
  }else if(process.argv[2]==='notifications'){
    const r=await request('/notifications?webhookId='+hook.webhookId);
    const records=Array.isArray(r)?r:r.notifications||[];
    process.stdout.write(JSON.stringify(records.slice(0,5).map(n=>({status:n.deliveryStatus,type:n.eventType})))+'\n');
  }else process.stdout.write(JSON.stringify({registered:true,status:hook.status,urlMatches:hook.url===target,eventCount:hook.eventTypes?.length})+'\n');
})().catch(err=>{process.stdout.write((/^Webhook management HTTP \d+ \((GET|POST|PUT)\)$/.test(err.message)?err.message:'Webhook management check failed')+'. No transaction was submitted.\n');process.exitCode=1;});
