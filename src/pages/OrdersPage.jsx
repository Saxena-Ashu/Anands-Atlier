import {useState} from 'react';
import {orderListRows} from '../lib/order-list';
import {DeliveryLegend} from '../components/production/DeliveryMark';
import { useWorkspace } from '../context/WorkspaceContext';
import { Icon } from '../components/ui';
import { stages } from '../lib/format';

// Styles stay with the page that owns them.

export default function OrdersPage() {
  const {
    page,
    search,
    setSearch,
    filter,
    setFilter,
    orders,
    table
  } = useWorkspace();
  const [quotationFilter,setQuotationFilter]=useState('all');
  const quotationPage=page==='Quotations';
  const rows=orderListRows(orders,{page,filter,quotationFilter});
  const pendingCount=orders.filter(o=>!o.invoice&&o.status==='Awaiting approval').length;
  const billedCount=orders.filter(o=>o.invoice).length;
  return <><section className="panel"><div className="section-heading"><div><h2>{page === 'Orders' ? 'The order book' : 'Your quotation register'}</h2><p>{page === 'Orders' ? 'From first measurement to final delivery.' : 'All original quotations, including those already billed. Billed quotations are locked against changes.'}</p></div><label className="search-field"><Icon name="search" size={18} /><input aria-label="Search orders" placeholder="Name, phone, order or invoice number" value={search} onChange={e => setSearch(e.target.value)} /></label></div>{page === 'Orders' && <div className="order-tabs">{['All orders', ...stages,'Closed'].map(s => <button className={filter === s ? 'selected' : ''} key={s} onClick={() => setFilter(s)}>{s}</button>)}</div>}{quotationPage&&<div className="order-tabs" role="group" aria-label="Quotation status">{[['all','All quotations',orders.length],['pending','Awaiting billing',pendingCount],['billed','Billed / locked',billedCount]].map(([id,label,count])=><button key={id} aria-pressed={quotationFilter===id} className={quotationFilter===id?'selected':''} onClick={()=>setQuotationFilter(id)}>{label} ({count})</button>)}</div>}<DeliveryLegend/>{table(rows,false,quotationPage?(quotationFilter==='pending'?'No quotations are awaiting billing.':quotationFilter==='billed'?'No quotations have been billed yet.':'No quotations match your search and store filters.'):'No orders match your current filters.')}</section></>;
}
