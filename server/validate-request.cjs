'use strict';
// Intentionally invalid token: verifies request parsing/rejection; cannot identify any card or charge it.
const {randomBytes}=require('node:crypto');
const fs=require('node:fs');
const {quote}=require('./payments.cjs');
const {gateway}=require('./gateway.cjs');
(async()=>{
  const catalog=JSON.parse(fs.readFileSync(process.env.PAYMENT_CATALOG,'utf8'));
  const a={firstName:'Checkout',lastName:'Preflight',address:'1 Test Street',city:'Denver',state:'CO',zip:'80222',country:'US'};
  const order={id:randomBytes(10).toString('hex'),quote:quote([{productId:catalog[0].id,qty:1}],catalog),customer:{email:'checkout-preflight@example.com',billing:a,shipping:a}};
  const response=await gateway().charge(order,{dataDescriptor:'COMMON.ACCEPT.INAPP.PAYMENT',dataValue:'INVALID-PREFLIGHT-NO-CARD-'+randomBytes(12).toString('hex')});
  const codes=response.messages?.message?.map(m=>m.code)||[];
  const transactionCodes=response.transactionResponse?.errors?.map(e=>String(e.errorCode))||[];
  const hasTransaction=!!response.transactionResponse?.transId&&response.transactionResponse.transId!=='0';
  process.stdout.write(JSON.stringify({result:response.messages?.resultCode,messageCodes:codes,transactionErrorCodes:transactionCodes,transactionCreated:hasTransaction,rejectedAtTokenValidation:codes.some(c=>['E00113','E00114','E00117'].includes(c)),requestSchemaRejected:codes.includes('E00003')})+'\n');
  if(hasTransaction)process.exitCode=1;
})().catch(()=>{process.stdout.write('Request validation unavailable; no card was provided.\n');process.exitCode=1;});
