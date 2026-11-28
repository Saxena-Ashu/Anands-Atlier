import {FeedbackMessage} from '../components/Feedback';
import { useWorkspace } from '../context/WorkspaceContext';
import { Icon } from '../components/ui';
import '../lib/format';

// Styles stay with the page that owns them.
const pageStyles = `
.art-0 {
  background:linear-gradient(135deg,#eeecdf,#d9d8be);
  color:#8c8862}
.art-1 {
  background:linear-gradient(135deg,#eee6de,#d9cabb);
  color:#a18b71}
.art-2 {
  background:linear-gradient(135deg,#e5e9de,#cbd3bd);
  color:#839271}
.store-detail-grid {
  display:grid;
  grid-template-columns:repeat(3,1fr);
  gap:22px}
.store-detail-art {
  height:150px;
  display:flex;
  align-items:center;
  justify-content:center;
  flex-direction:column;
  gap:17px}
.store-detail-art span {
  font:10px Georgia,serif;
  letter-spacing:3px}
.store-detail-body {
  padding:24px}
.store-detail h2 {
  margin:16px 0 8px;
  font-size:27px}
.store-detail p {
  font-size:14px}
.store-stats {
  display:flex;
  gap:45px;
  margin:25px 0;
  padding:20px 0;
  border-block:1px solid #ece9dd;
  color:#959781;
  font-size:12px}
.store-stats strong {
  display:block;
  font-size:26px;
  color:#6a715a;
  margin-bottom:7px}
.store-detail h4 {
  font-size:11px;
  letter-spacing:1px;
  color:#a0a18a;
  margin-bottom:15px}
.employee-row {
  display:flex;
  gap:10px;
  align-items:center;
  margin-bottom:14px;
  font-size:14px}
.employee-row small {
  margin-top:4px;
  font-size:11px}

@media(max-width:1000px) {
  .store-detail-grid {
  grid-template-columns:1fr 1fr}
}

@media(max-width:700px) {
  .store-detail-art {
  height:130px}
}
`;
export default function StoresPage() {
  const {
    data,
    isOwner,
    setPage,
    setStore,
    setSelected,
    setModal, perform, notify, error, busy
  } = useWorkspace();
  return <><style>{pageStyles}</style><><div className="section-heading"><div><h2>Three locations. One family.</h2><p>Your workspace supports up to 3 stores. {data.stores.length} of 3 in use.</p></div>{isOwner && <button className="secondary" disabled={data.stores.length >= 3} onClick={() => {setSelected(null);setModal('store')}}><Icon name="plus" size={16} />{data.stores.length >= 3 ? 'All 3 stores active' : 'Add store'}</button>}</div><div className="store-detail-grid">{data.stores.map((s, i) => <section className="panel store-detail" key={s.id}><div className={'store-detail-art art-' + i}><Icon name="store" size={48} /><span>ANAND’S ATELIER</span></div><div className="store-detail-body"><span className="live"><i />Active store</span>{isOwner&&<button className="text-button" style={{float:'right'}} onClick={()=>{setSelected(s.id);setModal('store')}}>Edit store</button>}<h2>{s.name}</h2><p>{s.address}</p><div className="store-stats"><span><strong>{data.orders.filter(o => o.store === s.id).length}</strong>Orders</span><span><strong>{data.employees.filter(e => e.store === s.id).length}</strong>Team members</span></div><h4>THE PEOPLE BEHIND THE CRAFT</h4>{data.employees.filter(e => e.store === s.id).map(e => <div className="employee-row" key={e.id}><span className="avatar">{e.name[0]}</span><div><strong>{e.name}</strong><small>{e.role}</small></div></div>)}<button className="whatsapp-button full" onClick={()=>{setSelected(s.id);setModal('whatsapp')}}><Icon name="whatsapp" size={17}/>WhatsApp · {data.integrations?.whatsapp?.find(w=>w.store===s.id)?.state==='connected'?'Connected':'Manage connection'}</button><button className="secondary full" onClick={() => {
              setStore(s.id);
              setPage('Orders');
            }}>Open store orders <Icon name="arrow" size={16} /></button>{isOwner&&<button className="text-button full" style={{marginTop:18}} disabled={busy} onClick={()=>{if(window.confirm(`Delete ${s.name}? Its WhatsApp connection will be removed. Stores containing orders or invoices cannot be deleted.`))perform('stores/delete',{id:s.id},()=>{setStore('all');notify('Store deleted')})}}>Delete store</button>}</div></section>)}</div>{error&&<FeedbackMessage>{error}</FeedbackMessage>}</></>;
}
