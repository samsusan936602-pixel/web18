'use strict';
// Tests signature delivery without disabling the live webhook or creating a payment.
const root='https://api.authorize.net/rest/v1/webhooks';
const authorization='Basic '+Buffer.from(process.env.AUTHORIZENET_API_LOGIN_ID+':'+process.env.AUTHORIZENET_TRANSACTION_KEY).toString('base64');
async function request(url,method='GET',body){
  const r=await fetch(url,{method,headers:{Authorization:authorization,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw new Error('Webhook self-test HTTP '+r.status);
  const t=await r.text();return t?JSON.parse(t):{};
}
(async()=>{
  let testId=null,passed=false,removed=false;
  try{
    const hook=await request(root,'POST',{name:'CHRISORA diagnostic '+Date.now(),url:'https://chrisora.com/api/payments/webhook',status:'inactive',eventTypes:['net.authorize.payment.authcapture.created']});
    testId=hook.webhookId;
    if(!testId||hook.status!=='inactive')throw new Error('Unexpected diagnostic configuration');
    await request(root+'/'+testId+'/pings','POST');passed=true;
  }finally{
    if(testId){await request(root+'/'+testId,'DELETE');removed=true;}
    process.stdout.write(JSON.stringify({signedGatewayPingPassed:passed,temporaryInactiveHookRemoved:removed})+'\n');
  }
})().catch(()=>{process.stdout.write('Diagnostic did not complete; live webhook was not altered.\n');process.exitCode=1;});
