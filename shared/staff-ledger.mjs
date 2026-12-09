const localDate=at=>{const d=new Date(at);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(d):''};
const rounded=n=>Math.round(Number(n||0)*100)/100;
export const cashMethod=method=>({UPI:'Current Account','Bank transfer':'Current Account',Card:'CC'}[method]||method||'Unrecorded');
export function workReceipts(payment,order){
 const rows=[];let before=0;
 for(const [index,entry] of (payment.history||[]).entries()){
  const paid=Number(entry.paid||0),delta=rounded(paid-before);before=paid;
  if(delta>0)rows.push({id:entry.id||entry.requestId||String(index),amount:delta,method:cashMethod(entry.method),at:entry.at||payment.updatedAt||order.created,note:entry.note||'',requestId:entry.requestId});
 }
 const opening=rounded(Number(payment.paid||0)-rows.reduce((n,r)=>n+r.amount,0));
 if(opening>0)rows.unshift({id:'opening',amount:opening,method:'Unrecorded',at:payment.history?.[0]?.at||payment.updatedAt||order.created,note:'Historical payment'});
 return rows;
}
export function staffLedgerRows(data){
 const rows=(data.employeeLedger||[]).map(row=>({...row,source:'employee',linked:false}));
 for(const order of data.orders||[])for(const [index,p] of (order.karigarPayments||[]).entries()){
  const key=order.id+':'+p.employee+':'+(p.itemId||index);
  if(p.amount>0)rows.push({id:'fee:'+key,employee:p.employee,store:order.store,type:'due',amount:p.amount,at:p.history?.find(entry=>entry.amount!==undefined)?.at||p.updatedAt||order.created,orderId:order.id,note:p.description||order.garment,source:'work',linked:true});
  for(const receipt of workReceipts(p,order))rows.push({...receipt,id:'work:'+key+':'+receipt.id,employee:p.employee,store:order.store,type:'payment',against:'fee:'+key,orderId:order.id,note:p.description||order.garment,source:'work',linked:true});
 }
 return rows.sort((a,b)=>(Date.parse(a.at)-Date.parse(b.at))||a.id.localeCompare(b.id));
}
export function cashbookRows(data){
 const rows=[...(data.expenses||[])];
 for(const order of data.orders||[]){
  const payments=order.customerPayments||[],explicit=rounded(payments.reduce((n,p)=>n+Number(p.amount||0),0)),opening=rounded(Number(order.paid||0)-explicit);
  const receipts=[...(opening>0?[{id:'opening',amount:opening,at:order.created||payments[0]?.at,method:order.initialPaymentMethod||'Unrecorded',reference:'Advance / historical receipt'}]:[]),...payments];
  for(const p of receipts)rows.push({id:'customer:'+order.id+':'+p.id,store:order.store,date:localDate(p.at),at:p.at,title:'Customer payment · '+order.id,payee:order.customer,amount:Number(p.amount),method:cashMethod(p.method),reference:p.reference||'',direction:'in',linked:true,orderId:order.id});
 }
 for(const r of staffLedgerRows(data).filter(r=>r.type==='payment')){
  const employee=(data.employees||[]).find(e=>e.id===r.employee);
  rows.push({id:'staff:'+r.id,store:r.store,date:r.date||localDate(r.at),at:r.at,title:(r.kind==='advance'?'Advance to '+(employee?.role==='Karigar'?'karigar':'employee'):r.source==='work'||employee?.role==='Karigar'?'Karigar payment':'Employee payment')+(r.orderId?' · '+r.orderId:''),payee:employee?.name||r.employee,employee:r.employee,amount:r.amount,method:cashMethod(r.method),notes:r.note,reference:r.voucherNo||'',direction:'out',linked:true,orderId:r.orderId});
 }
 for(const bill of data.purchases||[]){
  const payments=bill.payments||[],opening=rounded(Number(bill.paid||0)-payments.reduce((n,p)=>n+Number(p.amount||0),0));
  for(const p of [...(opening>0?[{id:'opening',amount:opening,date:bill.date,method:'Unrecorded',reference:'Historical supplier payment'}]:[]),...payments])rows.push({id:'supplier:'+bill.id+':'+p.id,store:bill.store,date:p.date||localDate(p.at),at:p.at,title:'Supplier payment · '+bill.billNumber,payee:bill.supplier,amount:Number(p.amount),method:cashMethod(p.method),reference:p.reference||'',direction:'out',linked:true,billId:bill.id});
 }
 return rows;
}
