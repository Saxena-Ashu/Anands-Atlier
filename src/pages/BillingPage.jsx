import { useWorkspace } from '../context/WorkspaceContext';
import { Icon, Status } from '../components/ui';
import { money } from '../lib/format';

// Styles stay with the page that owns them.

export default function BillingPage() {
  const {
    orders,
    setSelected,
    setModal,
    openOrder,
    sendWhatsApp
  } = useWorkspace();
  return <><section className="panel"><div className="section-heading"><div><h2>Beautiful work. Clear accounts.</h2><p>Outstanding {money(orders.filter(o=>o.invoice).reduce((total,o)=>total+o.invoice.balance,0))} · Total billed {money(orders.filter(o => o.invoice).reduce((s, o) => s + o.amount, 0))}</p></div></div><div className="table-wrap"><table><thead><tr><th>CUSTOMER / BILL</th><th>STATUS</th><th>TOTAL</th><th>PAID</th><th>BALANCE</th><th>ACTION</th></tr></thead><tbody>{orders.filter(o => o.status !== 'Awaiting approval').map(o => <tr key={o.id}><td><strong>{o.customer}</strong><small>{o.invoice.number} · {o.id}</small></td><td><Status value={o.status} /></td><td>{money(o.amount)}</td><td>{money(o.paid)}</td><td><strong>{money(o.amount - o.paid)}</strong></td><td><button className="text-button" onClick={() => {setSelected(o.id);setModal('invoice')}}>View invoice <Icon name="arrow" size={15} /></button><button className="text-button" onClick={()=>openOrder(o)} style={{marginLeft:12}}>Manage payment</button><button className="whatsapp-button" onClick={() => sendWhatsApp(o, o.paid<o.amount?'reminder':'bill')}><Icon name="whatsapp" size={16} /> {o.paid < o.amount ? 'Remind' : 'Share'}</button></td></tr>)}</tbody></table></div></section></>;
}
