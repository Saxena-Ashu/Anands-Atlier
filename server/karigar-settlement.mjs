import crypto from 'node:crypto';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export function settleKarigarBatch(db,body,user){
 if(user.role!=='Owner')fail('Only the owner can settle karigar payments',403);
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId||''))fail('Reopen the settlement form');
 if(!['Cash','CC','Current Account'].includes(body.method))fail('Choose a payment method');
 if(!Array.isArray(body.rows)||!body.rows.length||body.rows.length>100)fail('Select between 1 and 100 work fees');
 const copies=new Map(),seen=new Set(),targets=[];
 for(const row of body.rows){
  if(!row||typeof row!=='object'||Array.isArray(row))fail('Choose valid work fee records');
  const key=JSON.stringify([row.id,row.employee,row.itemId||null]);if(seen.has(key))fail('Select each work fee only once');seen.add(key);
  const original=db.orders.find(o=>o.id===row.id);if(!original)fail('Order not found',404);
  if(!copies.has(original.id))copies.set(original.id,structuredClone(original));
  const order=copies.get(original.id),payment=(order.karigarPayments||[]).find(p=>p.employee===row.employee&&(p.itemId||null)===(row.itemId||null));
  if(!payment)fail('Work fee not found',404);
  const previous=payment.history?.find(r=>r.requestId===body.requestId);
  if(previous){if(previous.method!==body.method)fail('Settlement reference already used with a different payment method',409);targets.push({duplicate:true});continue}
  const worker=db.employees.find(e=>e.id===payment.employee&&e.role==='Karigar');if(!worker)fail('Karigar not found',404);
  if(Number(row.expectedPaid)!==Number(payment.paid||0)||Number(row.expectedAmount)!==Number(payment.amount))fail('A selected work fee changed. Refresh and select the fees again.',409);
  const delta=Math.round((payment.amount-(payment.paid||0))*100)/100;if(!Number.isFinite(delta)||delta<=0)fail('A selected work fee is already settled',409);
  targets.push({order,payment,delta});
 }
 if(targets.some(r=>r.duplicate)){if(!targets.every(r=>r.duplicate))fail('Settlement reference already used. Reopen the form.',409);return {duplicate:true,count:targets.length}}
 const at=new Date().toISOString();
 for(const {payment,delta} of targets){payment.paid=payment.amount;payment.updatedAt=at;payment.updatedBy=user.id;payment.history??=[];payment.history.push({id:crypto.randomUUID(),requestId:body.requestId,delta,paid:payment.paid,amount:payment.amount,method:body.method,at,by:user.id,event:'Full work fee settlement'})}
 for(const [id,copy] of copies)Object.assign(db.orders.find(o=>o.id===id),copy);
 return {duplicate:false,count:targets.length,total:Math.round(targets.reduce((n,r)=>n+r.delta,0)*100)/100};
}
