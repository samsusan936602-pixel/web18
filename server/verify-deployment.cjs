'use strict';
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const {gateway}=require('./gateway.cjs');
(async()=>{
  const db=new DatabaseSync('/var/lib/chrisora-payments/orders.sqlite');
  // Only retire the exact uncharged order created by our isolated browser check.
  const test=db.prepare('SELECT state,customer FROM orders WHERE id=?').get('1518b180e170226b7851');
  if(test?.state==='ready'&&JSON.parse(test.customer).email==='checkout-check@example.com')db.prepare("UPDATE orders SET state='expired' WHERE id=? AND state='ready'").run('1518b180e170226b7851');
  const catalog=JSON.parse(fs.readFileSync(process.env.PAYMENT_CATALOG,'utf8'));
  const merchant=await gateway().inspect();
  process.stdout.write(JSON.stringify({merchantAuthenticated:true,liveMode:merchant.isTestMode===false,clientKeyMatches:merchant.publicClientKey===process.env.AUTHORIZENET_PUBLIC_CLIENT_KEY,products:catalog.length,stocked:catalog.filter(p=>p.stock>0).length,signedNotificationsReceived:db.prepare('SELECT count(*) n FROM events').get().n,realTransactions:db.prepare('SELECT count(*) n FROM orders WHERE transaction_id IS NOT NULL').get().n,testOrderState:db.prepare('SELECT state FROM orders WHERE id=?').get('1518b180e170226b7851')?.state})+'\n');
  db.close();
})().catch(()=>{process.stdout.write('Verification requires attention.\n');process.exitCode=1;});
