export function orderListRows(orders,{page='Orders',filter='All orders',quotationFilter='all'}={}){
 if(page==='Quotations')return orders.filter(o=>quotationFilter==='pending'?!o.invoice&&o.status==='Awaiting approval':quotationFilter==='billed'?Boolean(o.invoice):true);
 return orders.filter(o=>filter==='All orders'||(filter==='Closed'?o.lifecycleStatus==='Closed':o.status===filter&&o.lifecycleStatus!=='Closed'));
}
