import {customerDirectory} from './customer-directory.js';
import {supplierLedgers} from './supplier-ledger.js';
const sum=(rows,value)=>rows.reduce((n,row)=>n+Math.round(Number(value(row)||0)*100),0)/100;
export function managementDashboard(data,orders,store,today,from,to,owner){
 const visible=rows=>(rows||[]).filter(r=>!r.deletedAt&&(store==='all'||r.store===store));
 const list=visible(orders),billed=list.filter(o=>o.invoice),quotes=list.filter(o=>!o.invoice),active=list.filter(o=>o.invoice&&o.status!=='Delivered');
 const expenses=visible(data.expenses).filter(e=>e.direction!=='in'),purchases=visible(data.purchases),employees=visible(data.employees).filter(e=>e.role!=='Owner'&&e.role!=='Developer');
 const attendance=visible(data.attendance).filter(r=>r.date===today&&employees.some(e=>e.id===r.employee)),marked=new Set(attendance.map(r=>r.employee));
 const suppliers=supplierLedgers(data.suppliers||[],purchases,store),fees=owner?list.flatMap(o=>o.karigarPayments||[]):[];
 const overdue=list.filter(o=>o.status!=='Delivered'&&o.due?.slice(0,10)<today),ready=list.filter(o=>o.status==='Ready for delivery');
 const inRange=value=>{if(!value)return false;const day=String(value).length===10?value:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));return day>=from&&day<=to};
 const periodBills=billed.filter(o=>inRange(o.invoice.issuedAt||o.invoice.issued||o.created));
 return {orders:list,active,quotes,billed,overdue,ready,employees,attendance,unmarked:employees.filter(e=>!marked.has(e.id)),customers:customerDirectory(list).length,
  suppliers,supplierDue:sum(purchases,b=>Math.max(0,b.total-b.paid)),customerDue:sum(billed,o=>Math.max(0,o.amount-o.paid)),karigarDue:sum(fees,p=>Math.max(0,p.amount-(p.paid||0))),
  periodBills,periodOrders:list.filter(o=>inRange(o.created)),periodExpenses:sum(expenses.filter(e=>inRange(e.date)),e=>e.amount),periodSupplierPayments:sum(purchases.flatMap(p=>p.payments||[]).filter(p=>inRange(p.date)),p=>p.amount),
  billedValue:sum(periodBills,o=>o.amount),receivedOnBills:sum(periodBills,o=>o.paid),expenseCount:expenses.filter(e=>inRange(e.date)).length};
}
