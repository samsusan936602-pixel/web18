'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {gateway}=require('./gateway.cjs');
(async()=>{
  const db=new DatabaseSync('/var/lib/chrisora-payments/orders.sqlite',{readOnly:true});
  const products=JSON.parse(fs.readFileSync(process.env.PAYMENT_CATALOG,'utf8'));
  const roots='/var/www/chrisora.com/current';
  const missing=products.flatMap(p=>p.images.filter(i=>!fs.existsSync(path.join(roots,i))).map(()=>p.id));
  const files=['server.cjs','payments.cjs','gateway.cjs'].map(f=>({file:f,sha256:createHash('sha256').update(fs.readFileSync(path.join(__dirname,f))).digest('hex')}));
  const m=await gateway().inspect();
  process.stdout.write(JSON.stringify({catalogCount:products.length,uniqueIds:new Set(products.map(p=>p.id)).size,stocked:products.filter(p=>Number.isInteger(p.stock)&&p.stock>0).length,priced:products.filter(p=>Number.isFinite(p.price)&&p.price>0).length,missingProductImages:missing,merchantAuthenticated:true,liveMode:m.isTestMode===false,publicKeyMatches:m.publicClientKey===process.env.AUTHORIZENET_PUBLIC_CLIENT_KEY,processorConfigured:!!m.processors?.length,currencies:m.currencies,paymentMethods:m.paymentMethods,ordersByState:db.prepare('SELECT state,COUNT(*) count FROM orders GROUP BY state').all(),unresolvedEvents:db.prepare('SELECT COUNT(*) count FROM events WHERE done=0').get().count,integrity:db.prepare('PRAGMA quick_check').get(),files})+'\n');
  db.close();
})().catch(()=>{process.stdout.write('Read-only audit failed.\n');process.exitCode=1;});
