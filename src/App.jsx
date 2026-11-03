import AttendancePage from './pages/AttendancePage';
import WhatsAppDialog from './components/dialogs/WhatsAppDialog';
import ShareOfferDialog from './components/dialogs/ShareOfferDialog';
import InvoicePage from './pages/InvoicePage';
import InvoiceDialog from './components/dialogs/InvoiceDialog';
import CustomerDialog from './components/dialogs/CustomerDialog';
import OrderDialog from './components/dialogs/OrderDialog';
import WorkspaceStyles from './components/layout/WorkspaceStyles';
import QuotationDialog from './components/dialogs/QuotationDialog';
import TeamMemberDialog from './components/dialogs/TeamMemberDialog';
import StoreDialog from './components/dialogs/StoreDialog';
import OfferDialog from './components/dialogs/OfferDialog';
import TrackingDialog from './components/dialogs/TrackingDialog';
import NotificationsDialog from './components/dialogs/NotificationsDialog';
import SettingsDialog from './components/dialogs/SettingsDialog';
import ProfileDialog from './components/dialogs/ProfileDialog';
import ReferenceUploadPage from './pages/ReferenceUploadPage';
import PublicTrackingPage from './pages/PublicTrackingPage';
import LoginPage from './pages/LoginPage';
import { useEffect, useState } from 'react';
import { Icon, Brand, Status, Modal, Field, SharedStyles } from './components/ui';
import { money, date, stages } from './lib/format';
import { api } from './lib/api';
import { WorkspaceContext } from './context/WorkspaceContext';
import PublicOfferPage from './pages/PublicOfferPage';
import OverviewPage from './pages/OverviewPage';
import OrdersPage from './pages/OrdersPage';
import CustomersPage from './pages/CustomersPage';
import BillingPage from './pages/BillingPage';
import StoresPage from './pages/StoresPage';
import TeamPage from './pages/TeamPage';
import OffersPage from './pages/OffersPage';
export default function App() {
  return <><WorkspaceStyles /><SharedStyles /><AtelierApp /></>;
}
function AtelierApp() {
  const [user, setUser] = useState(null),
    [data, setData] = useState(null),
    [page, setPage] = useState('Overview'),
    [store, setStore] = useState('all'),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('All orders'),
    [modal, setModal] = useState(null),
    [selected, setSelected] = useState(null),
    [toast, setToast] = useState(''),
    [connected, setConnected] = useState(false),
    [team, setTeam] = useState([]),
    [pin, setPin] = useState(''),
    [loginId, setLoginId] = useState('e1'),
    [error, setError] = useState(''),
    [track, setTrack] = useState(new URLSearchParams(location.search).get('code')||''),
    [result, setResult] = useState(null),
    [busy, setBusy] = useState(false);
  const params = new URLSearchParams(location.search),
    upload = params.get('reference'),
    publicView = params.has('track');
  useEffect(() => {
    if (!publicView || !result) return;
    const timer = setInterval(() => api('public?code=' + encodeURIComponent(track)).then(setResult).catch(() => {}), 5000);
    return () => clearInterval(timer);
  }, [publicView, track, !!result]);
  useEffect(() => {
    api('team').then(setTeam).catch(() => {});
    api('me').then(setUser).catch(() => {});
    function expireSession() {
      setUser(null);
      setData(null);
      setModal(null);
      setConnected(false);
      setError('Session ended. Sign in again to continue.');
    }
    window.addEventListener('atelier-session-expired', expireSession);
    return () => window.removeEventListener('atelier-session-expired', expireSession);
  }, []);
  useEffect(() => {
    if (!user) return;
    const es = new EventSource('/api/events');
    es.onmessage = e => {
      setData(JSON.parse(e.data));
      setConnected(true);
    };
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, [user]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(''), 4500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const notify = m => setToast(m);
  async function perform(path, body, done) {
    setBusy(true);
    setError('');
    try {
      const r = await api(path, body);
      done?.(r);
      return r;
    } catch (e) {
      setError(e.message);
      notify(e.message);
    } finally {
      setBusy(false);
    }
  }
  const sendWhatsApp=(order,kind='update')=>perform('whatsapp/send',{orderId:order.id,kind},()=>notify('Submitted to WhatsApp'));
  const trackForm = <form onSubmit={e => {
    e.preventDefault();
    setResult(null);
    perform('public?code=' + encodeURIComponent(track), null, setResult);
  }}><Field label="Your unique tracking number" placeholder="Your 16-character order code" value={track} onChange={e => setTrack(e.target.value)} required /><button className="primary full" disabled={busy}>Check my order <Icon name="arrow" /></button>{error && <p className="error">{error}</p>}{result && <div className="tracking-result"><span className="eyebrow">CRAFTED WITH CARE</span><h2>{result.garment}</h2><Status value={result.status} /><p>{result.store} · Expected {date(result.due)}</p><div className="timeline">{stages.map((s, i) => <div className={i <= stages.indexOf(result.status) ? 'complete' : ''} key={s}><i>{i < stages.indexOf(result.status) ? '✓' : i + 1}</i><span>{s}</span></div>)}</div></div>}</form>;
  if(params.has('invoice'))return <InvoicePage token={params.get('invoice')}/>;
  if (params.has('offer')) return <PublicOfferPage id={params.get('offer')} />;
  if (upload) return <ReferenceUploadPage user={user} data={data} team={team} pin={pin} setPin={setPin} loginId={loginId} setLoginId={setLoginId} error={error} setError={setError} busy={busy} perform={perform} setUser={setUser} trackForm={trackForm} upload={upload} notify={notify} toast={toast} />;
  if (publicView) return <PublicTrackingPage user={user} data={data} team={team} pin={pin} setPin={setPin} loginId={loginId} setLoginId={setLoginId} error={error} setError={setError} busy={busy} perform={perform} setUser={setUser} trackForm={trackForm} upload={upload} notify={notify} toast={toast} />;
  if (!user) return <LoginPage user={user} data={data} team={team} pin={pin} setPin={setPin} loginId={loginId} setLoginId={setLoginId} error={error} setError={setError} busy={busy} perform={perform} setUser={setUser} trackForm={trackForm} upload={upload} notify={notify} toast={toast} />;
  if (!data) return <div className="loading"><Brand /><p>Opening your atelier…</p></div>;
  const isManager = ['Owner', 'Manager'].includes(user.role),
    isOwner = user.role === 'Owner';
  const orders = data.orders.filter(o => (store === 'all' || o.store === store) && (!search || [o.customer, o.id, o.garment].join(' ').toLowerCase().includes(search.toLowerCase())));
  const active = orders.filter(o => o.status !== 'Delivered'),
    approvals = orders.filter(o => o.status === 'Awaiting approval'),
    ready = orders.filter(o => o.status === 'Ready for delivery'),
    balance = orders.reduce((s, o) => s + o.amount - o.paid, 0);
  const nav = [['WORKSPACE', [['Overview', 'grid'], ['Orders', 'orders'], ['Quotations', 'bill'], ['Customers', 'users'], ['Billing & payments', 'wallet']]], ['MANAGEMENT', [['Stores', 'store'], ['Attendance', 'users'], ['Team & access', 'users'], ['Offers & campaigns', 'tag']]]];
  const openOrder = o => {
      setSelected(o.id);
      setModal('order');
      setError('');
    },
    current = data.orders.find(o => o.id === selected);
  const table = (rows, compact = false) => <div className="table-wrap"><table><thead><tr><th>ORDER / CUSTOMER</th><th>GARMENT</th><th>STORE</th><th>STATUS</th><th>DELIVERY</th>{!compact && <th>AMOUNT</th>}<th /></tr></thead><tbody>{rows.map(o => <tr key={o.id} onClick={() => openOrder(o)} tabIndex="0" onKeyDown={e => e.key === 'Enter' && openOrder(o)}><td><div className="customer-cell"><span className={'avatar color-' + o.customer.length % 4}>{o.customer.split(' ').map(n => n[0]).slice(0, 2).join('')}</span><div><strong>{o.customer}</strong><small>#{o.id}</small></div></div></td><td>{o.garment}</td><td><span className="store-label">{data.stores.find(s => s.id === o.store)?.name}</span></td><td><Status value={o.status} /></td><td className="date-cell">{date(o.due)}<small>2026</small></td>{!compact && <td><strong>{money(o.amount)}</strong></td>}<td><Icon name="chevron" size={16} /></td></tr>)}</tbody></table>{!rows.length && <div className="empty">No orders here yet. Create a quotation to begin.</div>}</div>;
  const workspace = {
    user,
    data,
    page,
    store,
    search,
    setSearch,
    filter,
    setFilter,
    orders,
    active,
    approvals,
    ready,
    balance,
    isManager,
    isOwner,
    table,
    setPage,
    setStore,
    setModal,
    setSelected,
    setError,
    openOrder,
    sendWhatsApp,
    modal,
    selected,
    current,
    error,
    busy,
    perform,
    notify,
    setUser,
    setData,
    connected,
    trackForm
  };
  return <WorkspaceContext.Provider value={workspace}><div className="app-shell"><aside className="sidebar"><Brand /><div className="workspace-label"><span className="workspace-icon"><Icon name="store" size={17} /></span><div>Atelier workspace<small>{isOwner ? 'Owner workspace' : user.role + ' workspace'}</small></div><Icon name="down" size={14} /></div><nav>{nav.map(([title, items]) => <div className="nav-group" key={title}><span>{title}</span>{items.filter(([n]) => isManager || !['Billing & payments', 'Stores', 'Attendance', 'Team & access', 'Offers & campaigns'].includes(n)).map(([n, icon]) => <button key={n} className={page === n ? 'nav-item active' : 'nav-item'} onClick={() => {
              setPage(n);
              setSearch('');
              setFilter('All orders');
            }}><Icon name={icon} size={19} />{n}{n === 'Quotations' && approvals.length > 0 && <b>{approvals.length}</b>}</button>)}</div>)}</nav><div className="sidebar-bottom"><div className="craft-note"><Icon name="scissors" size={21} /><h4>Made for your craft.</h4><p>A little more focus on what<br />you love. We’ll handle the rest.</p><span>THE ATELIER PROMISE <span>✧</span></span></div><button className="nav-item" onClick={() => setModal('settings')}><Icon name="settings" size={19} />Settings & help</button><button className="profile" onClick={() => setModal('profile')}><span className="avatar owner">{user.name[0]}</span><div><strong>{user.name}</strong><small>{user.role} · Anand’s Atelier</small></div><Icon name="down" size={14} /></button></div></aside>
<div className="main-shell"><header className="topbar"><div className="breadcrumb">Workspace <Icon name="chevron" size={13} /><strong>{page}</strong></div><div className="top-actions"><button className="public-link" onClick={() => setModal('tracking')}><Icon name="link" size={16} />Customer tracking</button><span className={'live ' + (!connected ? 'offline' : '')}><i />{connected ? 'Live workspace' : 'Reconnecting'}</span><button className="notification icon-button" onClick={() => setModal('notifications')} aria-label="Notifications"><Icon name="bell" /><i /></button><button className="avatar owner small-avatar" aria-label="Your profile" onClick={() => setModal('profile')}>{user.name[0]}</button></div></header><main><div className="page-heading"><div><div className="eyebrow">YOUR ATELIER, AT A GLANCE</div><h1>{page === 'Overview' ? `Good morning, ${user.name.split(' ')[0]}.` : page}<span className="heading-dot">{page === 'Overview' ? '✧' : ''}</span></h1><p>{page === 'Overview' ? "A new day of beautiful possibilities. Here’s how your atelier is doing." : 'Thoughtfully organised. Beautifully in sync.'}</p></div><div className="page-actions"><select aria-label="Filter by store" value={store} onChange={e => setStore(e.target.value)}><option value="all">All stores</option>{data.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>{user.role !== 'Tailor' && <button className="primary" onClick={() => {
                setError('');
                setModal('new');
              }}><Icon name="plus" size={18} />New quotation</button>}</div></div>
{page === 'Overview' && <OverviewPage />}
{['Orders', 'Quotations'].includes(page) && <OrdersPage />}
{page === 'Customers' && <CustomersPage />}
{page === 'Billing & payments' && <BillingPage />}
{page === 'Stores' && <StoresPage />}
{page === 'Attendance' && isManager && <AttendancePage />}
{page === 'Team & access' && <TeamPage />}
{page === 'Offers & campaigns' && <OffersPage />}
<footer className="page-footer"><span>ANAND’S ATELIER <span>·</span> Thoughtfully crafted, beautifully managed.</span><span><i className="tiny-live" />{connected ? 'All changes saved live' : 'Connecting to your atelier'}</span></footer></main></div>
{modal === 'new' && <QuotationDialog />}
{modal === 'editQuotation' && current && !current.invoice && <QuotationDialog quotation={current}/> }
{modal === 'customer' && current && <CustomerDialog />}
{modal === 'order' && current && <OrderDialog />}
{modal==='invoice'&&current?.invoice&&<InvoiceDialog/>}
{modal === 'employee' && <TeamMemberDialog />}
{modal === 'store' && <StoreDialog />}
{modal === 'offer' && <OfferDialog />}
{modal === 'tracking' && <TrackingDialog />}
{modal === 'notifications' && <NotificationsDialog />}
{modal === 'settings' && <SettingsDialog />}
{modal==='whatsapp'&&data.stores.some(s=>s.id===selected)&&<WhatsAppDialog/>}
{modal==='shareOffer'&&data.offers.some(o=>o.id===selected)&&<ShareOfferDialog/>}
{modal === 'profile' && <ProfileDialog />}
{toast && <div className="toast" role="status"><Icon name="check" size={18} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><Icon name="close" size={16} /></button></div>}
</div></WorkspaceContext.Provider>;
}

