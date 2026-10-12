'use strict';
const { randomBytes, createHmac, timingSafeEqual } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { appendFileSync } = require('node:fs');
const STATES=new Set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' '));
class InputError extends Error { constructor(field) { super(field); this.field=field; } }
function text(value,field,max=60) {
  if(typeof value!=='string'||!value.trim()||value.length>max||/[\x00-\x1f]/.test(value)) throw new InputError(field);
  return value.trim();
}
function address(a,label) {
  if(!a || typeof a!=='object') throw new InputError(label);
  const out={};
  const lengths={firstName:50,lastName:50,address:60,city:40,state:40,zip:20,country:2};
  for(const k of Object.keys(lengths))out[k]=text(a[k],`${label}.${k}`,lengths[k]);
  out.country=out.country.toUpperCase();
  if(out.country==='US')out.state=out.state.toUpperCase();
  if(label==='shipping' && out.country!=='US') throw new InputError('shipping.country');
  if(!/^[A-Z]{2}$/.test(out.country)) throw new InputError(`${label}.country`);
  if(out.country==='US') {
    if(!STATES.has(out.state)) throw new InputError(`${label}.state`);
    if(!/^\d{5}(-\d{4})?$/.test(out.zip)||/^00000/.test(out.zip)) throw new InputError(`${label}.zip`);
  }
  return out;
}
function quote(items,catalog) {
  if(!Array.isArray(items)||!items.length||items.length>200) throw new InputError('cart');
  const quantities=new Map();
  const lines=items.map(item=>{
    const product=catalog.find(p=>p.id===item.productId);
    if(!product||!Number.isSafeInteger(item.qty)||item.qty<1) throw new InputError('cart');
    const count=(quantities.get(product.id)||0)+item.qty; quantities.set(product.id,count);
    if(!Number.isSafeInteger(product.stock)||count>product.stock) throw new InputError('quantity');
    const selected={};
    if(item.variant && (typeof item.variant!=='object'||Array.isArray(item.variant))) throw new InputError('variant');
    for(const [k,v] of Object.entries(item.variant||{})) {
      const variant=product.variants?.find(a=>a.name===k);
      if(!variant?.options.includes(v)) throw new InputError('variant');
      selected[k]=v;
    }
    for(const option of product.variants||[])if(!Object.hasOwn(selected,option.name))selected[option.name]=option.options[0];
    const unit=Math.round(product.price*100);
    if(!Number.isSafeInteger(unit)||unit<1) throw new InputError('cart');
    return {productId:product.id,name:product.name,qty:item.qty,unit,variant:selected};
  });
  const subtotal=lines.reduce((sum,l)=>sum+l.unit*l.qty,0);
  // Preserve the existing store calculation; a destination-aware tax service is not configured.
  const shipping=subtotal>7500?0:799, tax=Math.round(subtotal*29/1000),total=subtotal+shipping+tax;
  if(total>1000000) throw new InputError('cart');
  return {lines,subtotal,shipping,tax,total,currency:'USD'};
}
function verifySignature(raw,signature,key) {
  if(!/^[a-f0-9]{128}$/i.test(key||'')||!/^sha512=[a-f0-9]{128}$/i.test(signature||'')) return false;
  // Webhook ping verified against the live gateway: use the signature key TEXT.
  // This differs from the hex-decoded key used by some transaction hash APIs.
  const expected=createHmac('sha512',Buffer.from(key,'utf8')).update(raw).digest();
  return timingSafeEqual(expected,Buffer.from(signature.slice(7),'hex'));
}
class PaymentStore {
  constructor(file,eventLog=null) {
    this.eventLog=eventLog;
    this.db=new DatabaseSync(file);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
      CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, quote TEXT NOT NULL, customer TEXT NOT NULL, state TEXT NOT NULL, transaction_id TEXT, response_code TEXT);
      CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, received INTEGER NOT NULL, event_type TEXT NOT NULL, transaction_id TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0, next_try INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, reference TEXT, transaction_id TEXT, state TEXT, amount INTEGER, response_code TEXT);
      CREATE TABLE IF NOT EXISTS refunds(id TEXT PRIMARY KEY, reference TEXT NOT NULL, amount INTEGER NOT NULL, state TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS reconciliation_checks(id TEXT PRIMARY KEY, next_try INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS orders_owner ON orders(owner,created);`);
  }
  create(owner,q,customer,now=Date.now()) {
    const id=randomBytes(10).toString('hex');
    // A session can review a replacement order, but only its newest review may be paid.
    this.db.prepare("UPDATE orders SET state='expired' WHERE owner=? AND state='ready'").run(owner);
    this.db.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?,?,NULL,NULL)').run(id,owner,now,now+900000,JSON.stringify(q),JSON.stringify(customer),'ready');
    return this.get(id);
  }
  get(id) {const row=this.db.prepare('SELECT * FROM orders WHERE id=?').get(id);return row?{...row,quote:JSON.parse(row.quote),customer:JSON.parse(row.customer)}:null;}
  active(owner) {return this.db.prepare("SELECT id FROM orders WHERE owner=? AND state IN ('verifying','authorizedPendingCapture','held') ORDER BY created DESC LIMIT 1").get(owner);}
  latest(owner) {return this.db.prepare('SELECT id FROM orders WHERE owner=? ORDER BY created DESC LIMIT 1').get(owner);}
  claim(id,owner,now=Date.now()) {
    this.db.prepare("UPDATE orders SET state='expired' WHERE id=? AND owner=? AND state='ready' AND expires<=?").run(id,owner,now);
    // Commit the single-use claim BEFORE any network request. Ambiguous outcomes never retry a charge.
    return this.db.prepare("UPDATE orders SET state='verifying' WHERE id=? AND owner=? AND state='ready' AND expires>? AND NOT EXISTS(SELECT 1 FROM orders p WHERE p.owner=? AND p.state IN ('verifying','held','authorizedPendingCapture'))").run(id,owner,now,owner).changes===1;
  }
  status(id,state,transactionId=null,responseCode=null) {
    this.db.prepare('UPDATE orders SET state=?,transaction_id=COALESCE(?,transaction_id),response_code=COALESCE(?,response_code) WHERE id=?').run(state,transactionId,responseCode===null?null:String(responseCode),id);
    if(this.eventLog){const row=this.get(id);try{appendFileSync(this.eventLog,JSON.stringify({at:new Date().toISOString(),reference:id,transactionId:row.transaction_id,state,amount:row.quote.total,responseCode})+'\n',{mode:0o600});}catch{process.stderr.write('Payment event file unavailable; durable database retained.\n');}}
  }
  confirm(id,t) {
    const order=this.get(id);
    if(!order || t.order?.invoiceNumber!==id || (order.transaction_id && order.transaction_id!==t.transId) || Math.round(Number(t.authAmount)*100)!==order.quote.total) throw new Error('Transaction mismatch');
    const map={capturedPendingSettlement:'capturedPendingSettlement',settledSuccessfully:'settled',authorizedPendingCapture:'authorizedPendingCapture',FDSPendingReview:'held',FDSAuthorizedPendingReview:'held',declined:'declined',voided:'voided',expired:'expired',generalError:'failed',settlementError:'review'};
    const next=map[t.transactionStatus]||'verifying';
    // Do not downgrade a settled/voided transaction from an earlier response.
    if(['refunded','partially_refunded','refund_pending'].includes(order.state))return;
    if(['settled','voided'].includes(order.state)&&!['settled','voided'].includes(next)) return;
    if(order.state===next && order.transaction_id===String(t.transId))return;
    this.status(id,next,String(t.transId),t.responseCode);
    this.db.prepare('INSERT INTO audit(at,reference,transaction_id,state,amount,response_code) VALUES(?,?,?,?,?,?)').run(Date.now(),id,String(t.transId),next,order.quote.total,String(t.responseCode||''));
  }
  enqueue(event) {
    const id=text(event.notificationId,'event',80), type=text(event.eventType,'event',100),trans=String(event.payload?.id||'');
    if(!/^net\.authorize\.payment\.(authcapture\.created|void\.created|refund\.created|fraud\.(held|approved|declined))$/.test(type) || !/^\d{1,30}$/.test(trans)) throw new InputError('event');
    this.db.prepare('INSERT OR IGNORE INTO events(id,received,event_type,transaction_id) VALUES(?,?,?,?)').run(id,Date.now(),type,trans);
  }
  refund(t){
    const row=this.db.prepare('SELECT id FROM orders WHERE transaction_id=?').get(String(t.refTransId||''));
    if(!row)return;
    const order=this.get(row.id),amount=Math.round(Number(t.settleAmount||t.authAmount)*100);
    if(!Number.isSafeInteger(amount)||amount<=0||amount>order.quote.total||!['refundPendingSettlement','refundSettledSuccessfully'].includes(t.transactionStatus))throw new Error('Refund requires review');
    this.db.prepare('INSERT INTO refunds VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state').run(String(t.transId),row.id,amount,t.transactionStatus);
    const refunds=this.db.prepare('SELECT * FROM refunds WHERE reference=?').all(row.id);
    const settled=refunds.filter(r=>r.state==='refundSettledSuccessfully').reduce((n,r)=>n+r.amount,0);
    this.status(row.id,settled>=order.quote.total?'refunded':refunds.some(r=>r.state==='refundPendingSettlement')?'refund_pending':'partially_refunded');
  }
  close(){this.db.close();}
}
module.exports={InputError,address,quote,verifySignature,PaymentStore};
