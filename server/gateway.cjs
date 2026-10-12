'use strict';
function gateway(env=process.env,transport=fetch) {
  const sandbox=env.PAYMENT_ENV==='sandbox';
  const endpoint=sandbox?'https://apitest.authorize.net/xml/v1/request.api':'https://api.authorize.net/xml/v1/request.api';
  async function request(name,body={}) {
    const response=await transport(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),body:JSON.stringify({[name]:{merchantAuthentication:{name:env.AUTHORIZENET_API_LOGIN_ID,transactionKey:env.AUTHORIZENET_TRANSACTION_KEY},...body}})});
    if(!response.ok) throw new Error('Payment service unavailable');
    return JSON.parse((await response.text()).replace(/^\uFEFF/,''));
  }
  return {
    async inspect(){
      const auth=await request('authenticateTestRequest');
      if(auth.messages?.resultCode!=='Ok') throw new Error('Merchant authentication failed');
      const details=await request('getMerchantDetailsRequest');
      if(details.messages?.resultCode!=='Ok') throw new Error('Merchant details unavailable');
      return details;
    },
    async details(id){const r=await request('getTransactionDetailsRequest',{transId:id});if(r.messages?.resultCode!=='Ok'||!r.transaction)throw new Error('Verification pending');return r.transaction;},
    async charge(order,opaqueData){
      const q=order.quote,c=order.customer;
      // Preserve the full invoice in our order DB; keep gateway line-item metadata within its limit.
      const lineItem=q.lines.length<=30?q.lines.map(l=>({itemId:l.productId.slice(0,31),name:l.name.slice(0,31),description:Object.entries(l.variant||{}).map(([k,v])=>k+': '+v).join('; ').slice(0,255)||'Standard',quantity:String(l.qty),unitPrice:(l.unit/100).toFixed(2)})):[{itemId:order.id,name:'CHRISORA merchandise',quantity:'1',unitPrice:(q.subtotal/100).toFixed(2)}];
      return request('createTransactionRequest',{refId:order.id,transactionRequest:{
        transactionType:'authCaptureTransaction',amount:(q.total/100).toFixed(2),payment:{opaqueData},
        order:{invoiceNumber:order.id,description:'CHRISORA order'},
        lineItems:{lineItem},
        tax:{amount:(q.tax/100).toFixed(2),name:'Sales tax'},shipping:{amount:(q.shipping/100).toFixed(2),name:'Standard shipping'},
        customer:{email:c.email},billTo:c.billing,shipTo:c.shipping,
        transactionSettings:{setting:[{settingName:'duplicateWindow',settingValue:'180'}]}
      }});
    }
  };
}
module.exports={gateway};
