export function matchesOrderSearch(order,query,storeName=''){
 const terms=String(query||'').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 if(!terms.length)return true;
 const fields=[order.customer,order.phone,order.customerAddress,order.customerGstin,order.amount,order.paid,order.amount-order.paid,order.id,order.garment,order.fabric,order.notes,order.status,order.tracking,order.due,order.invoice?.number,order.invoice?.customer?.name,order.invoice?.customer?.phone,order.invoice?.customer?.address,order.invoice?.customer?.gstin,storeName];
 const text=fields.filter(v=>v!=null).join(' ').toLocaleLowerCase();
 const phones=[order.phone,order.invoice?.customer?.phone].filter(Boolean).map(p=>p.replace(/\D/g,''));
 return terms.every(term=>text.includes(term)||(/[\d]/.test(term)&&/^[+\d().-]+$/.test(term)&&phones.some(p=>p.includes(term.replace(/\D/g,'')))));
}
