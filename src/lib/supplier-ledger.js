export const supplierNameKey=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
export const expensePayment=method=>method==='Card'?'CC':['UPI','Bank transfer','Online'].includes(method)?'Current Account':method;
export function supplierLedgers(profiles=[],bills=[],store='all'){
 const ledgers=new Map(),byName=new Map();
 for(const profile of profiles.filter(p=>!p.deletedAt&&(store==='all'||p.store===store))){const ledger={...profile,key:profile.id,bills:[]};ledgers.set(ledger.key,ledger);byName.set(profile.store+'|'+supplierNameKey(profile.name),ledger)}
 for(const bill of bills.filter(b=>!b.deletedAt&&(store==='all'||b.store===store))){
  const key=bill.store+'|'+supplierNameKey(bill.supplier);
  let ledger=(ledgers.get(bill.supplierId)?.store===bill.store?ledgers.get(bill.supplierId):null)||byName.get(key);
  if(!ledger){ledger={key:'legacy:'+key,name:bill.supplier,store:bill.store,phone:bill.phone||'',address:'',bills:[]};ledgers.set(ledger.key,ledger);byName.set(key,ledger)}
  ledger.bills.push(bill);if(!ledger.phone&&bill.phone)ledger.phone=bill.phone;
 }
 return [...ledgers.values()].map(ledger=>({...ledger,total:ledger.bills.reduce((n,b)=>n+Math.round(b.total*100),0)/100,paid:ledger.bills.reduce((n,b)=>n+Math.round(b.paid*100),0)/100})).sort((a,b)=>a.name.localeCompare(b.name));
}
export function supplierStatement(bills,{from='',to=''}={}){
 const events=bills.flatMap(bill=>[
  {id:'bill:'+bill.id,date:bill.date,at:bill.createdAt||bill.date,kind:'bill',billId:bill.id,billNumber:bill.billNumber,description:'Supplier bill',debit:bill.total,credit:0},
  ...(bill.payments||[]).map(p=>({id:'payment:'+p.id,date:p.date,at:p.at||p.date,kind:'payment',billId:bill.id,billNumber:bill.billNumber,description:p.method+(p.reference?' · '+p.reference:''),debit:0,credit:p.amount}))
 ]).sort((a,b)=>a.date.localeCompare(b.date)||a.at.localeCompare(b.at)||(a.kind===b.kind?a.id.localeCompare(b.id):a.kind==='bill'?-1:1));
 let opening=0,running=0;const rows=[];
 for(const event of events){const movement=Math.round(event.debit*100)-Math.round(event.credit*100);if(from&&event.date<from){opening+=movement;running+=movement;continue}if(to&&event.date>to)continue;running+=movement;rows.push({...event,balance:running/100})}
 return {opening:opening/100,closing:running/100,rows,debit:rows.reduce((n,r)=>n+Math.round(r.debit*100),0)/100,credit:rows.reduce((n,r)=>n+Math.round(r.credit*100),0)/100};
}
