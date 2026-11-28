import {indiaDate} from '../../shared/quotation.mjs';
export const paymentState=order=>Math.round((order.amount-order.paid)*100)<=0?'settled':Math.round(order.paid*100)>0?'partial':'unpaid';
export const billDate=order=>{const value=order.invoice?.issuedAt;return value&&Number.isFinite(Date.parse(value))?indiaDate(new Date(value)):''};
export function filterBills(orders,filters={},now=new Date()){
 const today=indiaDate(now),next=new Date(today+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+7);const week=next.toISOString().slice(0,10);
 const rows=orders.filter(order=>{
  if(!order.invoice)return false;
  const state=paymentState(order),due=(order.invoice.dueDate||order.due||'').slice(0,10),issued=billDate(order);
  if(filters.payment&&filters.payment!=='all'&&(filters.payment==='outstanding'?state==='settled':filters.payment!==state))return false;
  if(filters.status&&filters.status!=='all'&&order.status!==filters.status)return false;
  if(filters.from&&issued<filters.from||filters.to&&issued>filters.to)return false;
  if(filters.due&&filters.due!=='all'){
   if(state==='settled')return false;
   if(filters.due==='overdue'&&(!due||due>=today))return false;
   if(filters.due==='today'&&due!==today)return false;
   if(filters.due==='week'&&(!due||due<today||due>week))return false;
   if(filters.due==='none'&&due)return false;
  }
  return true;
 });
 return rows.slice().sort((a,b)=>filters.sort==='balance'?Math.round((b.amount-b.paid)*100)-Math.round((a.amount-a.paid)*100):filters.sort==='due'?(a.invoice.dueDate||a.due||'9999').localeCompare(b.invoice.dueDate||b.due||'9999'):filters.sort==='oldest'?Date.parse(a.invoice.issuedAt)-Date.parse(b.invoice.issuedAt):Date.parse(b.invoice.issuedAt)-Date.parse(a.invoice.issuedAt));
}
