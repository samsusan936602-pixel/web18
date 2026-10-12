'use strict';
const {DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync('/var/lib/chrisora-payments/orders.sqlite');
let retired=0;
for(const id of ['01a7829227d807cf2b07','b2ce0fba83d09f55a323']){
  const row=db.prepare('SELECT state,customer,transaction_id FROM orders WHERE id=?').get(id);
  if(row?.state==='ready'&&!row.transaction_id&&JSON.parse(row.customer).email==='catalog-review@example.com')retired+=db.prepare("UPDATE orders SET state='expired' WHERE id=? AND state='ready' AND transaction_id IS NULL").run(id).changes;
}
process.stdout.write(JSON.stringify({unchargedReviewOrdersRetired:retired})+'\n');db.close();
