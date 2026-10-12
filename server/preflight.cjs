'use strict';
const {gateway}=require('./gateway.cjs');
(async()=>{
  const d=await gateway().inspect();
  process.stdout.write(JSON.stringify({authenticated:true,isTestMode:d.isTestMode,publicClientKeyMatches:d.publicClientKey===process.env.AUTHORIZENET_PUBLIC_CLIENT_KEY,processorConfigured:Array.isArray(d.processors)?d.processors.length>0:!!d.processors,paymentMethods:d.paymentMethods,currencies:d.currencies})+'\n');
})().catch(()=>{process.stdout.write('Merchant authentication/details verification failed; no charge attempted.\n');process.exitCode=1;});
