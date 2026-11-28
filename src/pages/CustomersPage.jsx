import {matchesOrderSearch} from '../lib/search';
import { useWorkspace } from '../context/WorkspaceContext';
import { Icon } from '../components/ui';
import { money } from '../lib/format';

// Styles stay with the page that owns them.
const pageStyles = `
.customer-grid {
  display:grid;
  grid-template-columns:repeat(3,1fr);
  gap:18px;
  padding:5px 22px 22px}
.customer-card {
  border:1px solid #e8e5d8;
  border-radius:7px;
  padding:24px;
  text-align:left}
.customer-card:hover {
  background:#f6f4ea}
.customer-card .avatar {
  width:44px;
  height:44px}
.customer-card h3 {
  font:20px Georgia,serif;
  margin:16px 0 8px}
.customer-card p {
  font-size:14px}
.customer-card>div {
  display:flex;
  justify-content:space-between;
  margin:18px 0;
  color:#92957f;
  font-size:14px;
  border-top:1px solid #e9e6dc;
  padding-top:15px}
.customer-card small {
  color:#9c9563;
  font-size:12px}

@media(max-width:1000px) {
  .customer-grid,.offer-grid {
  grid-template-columns:1fr 1fr}
}

@media(max-width:700px) {
  .store-detail-grid,.customer-grid,.offer-grid {
  grid-template-columns:1fr}
.customer-grid {
  padding:0 15px 15px}
}
`;
export default function CustomersPage() {
  const {
    search,
    setSearch,
    data, store,
    setModal,
    setSelected
  } = useWorkspace();
  const groups = new Map();
  for (const order of data.orders.filter(o=>store==='all'||o.store===store)) {
    const key = order.store + ':' + (order.phone?.replace(/\D/g, '') || order.id);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(order);
  }
  return <><style>{pageStyles}</style><section className="panel"><div className="section-heading"><div><h2>People behind the perfect fit</h2><p>Customer history, measurements, and every creation.</p></div><label className="search-field"><Icon name="search" /><input aria-label="Search customers" placeholder="Name, phone, order or customer details" value={search} onChange={e => setSearch(e.target.value)} /></label></div><div className="customer-grid">{[...groups].filter(([,os])=>os.some(o=>matchesOrderSearch(o,search,data.stores.find(s=>s.id===o.store)?.name))).map(([key, os]) => {
          const name = os[0].customer;
          return <button className="customer-card" key={key} onClick={() => {
            setSelected(os[0].id);
            setModal('customer');
          }}><span className="avatar">{name.split(' ').map(n => n[0]).join('')}</span><h3>{name}</h3><p>{os[0].phone || 'Phone not added'}</p><div><span>{os.length} orders</span><strong>{money(os.reduce((t, o) => t + o.amount, 0))}</strong></div><small>Edit details & view orders →</small></button>;
        })}</div></section></>;
}
