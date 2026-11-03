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
    approvals,
    table
  } = useWorkspace();
  return <><section className="panel"><div className="section-heading"><div><h2>{page === 'Orders' ? 'The order book' : 'Quotations awaiting your touch'}</h2><p>{page === 'Orders' ? 'From first measurement to final delivery.' : 'Review the details, finalise the bill, and assign your craftsperson.'}</p></div><label className="search-field"><Icon name="search" size={18} /><input placeholder="Search orders or customers" value={search} onChange={e => setSearch(e.target.value)} /></label></div>{page === 'Orders' && <div className="order-tabs">{['All orders', ...stages].map(s => <button className={filter === s ? 'selected' : ''} key={s} onClick={() => setFilter(s)}>{s}</button>)}</div>}{table((page === 'Quotations' ? approvals : orders).filter(o => filter === 'All orders' || o.status === filter))}</section></>;
}
