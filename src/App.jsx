import StaffLedgerPage from './pages/StaffLedgerPage';
import LoginApprovalsNotice from './components/dashboard/LoginApprovalsNotice';
import {flushSync} from 'react-dom';
import ExpensesPage from './pages/ExpensesPage';
import CustomerJourney from './components/production/CustomerJourney';
import {FeedbackMessage,FeedbackToast} from './components/common/Feedback';
import Select from './components/common/Select';
import DeveloperPage from './pages/DeveloperPage';
import {deliveryUrgency} from './lib/delivery';
import {matchesOrderSearch} from './lib/search';
import { RequiredPasswordChange } from './components/auth/PasswordForm';
import DeliveryMark, { DeliveryStyles } from './components/production/DeliveryMark';
import AttendancePage from './pages/AttendancePage';
import KarigarPaymentsPage from './pages/KarigarPaymentsPage';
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
import ProfileDialog from './components/dialogs/ProfileDialog';
import ReferenceUploadPage from './pages/ReferenceUploadPage';
import PublicTrackingPage from './pages/PublicTrackingPage';
import LoginPage from './pages/LoginPage';
import { useEffect, useState } from 'react';
import { Icon, Brand, Status, Field, SharedStyles } from './components/ui';
import { money, date } from './lib/format';
import { api } from './lib/api';
import {syncWorkspace} from './lib/workspace-sync.js';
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
  return <><WorkspaceStyles /><SharedStyles /><DeliveryStyles /><AtelierApp /></>;
}
function AtelierApp() {
  const [collapsedGroups,setCollapsedGroups]=useState({});
  const [sidebarCollapsed,setSidebarCollapsed]=useState(false),[mobileOpen,setMobileOpen]=useState(false);
  const [isMobile,setIsMobile]=useState(()=>window.matchMedia('(max-width:700px)').matches);
  useEffect(()=>{const query=window.matchMedia('(max-width:700px)');const update=()=>{setIsMobile(query.matches);if(!query.matches)setMobileOpen(false)};query.addEventListener('change',update);return()=>query.removeEventListener('change',update)},[]);
  useEffect(()=>{if(!mobileOpen)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';const close=e=>{if(e.key==='Escape')setMobileOpen(false)};window.addEventListener('keydown',close);return()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',close)}},[mobileOpen]);
  const toggleSidebar=()=>{if(window.matchMedia('(max-width:700px)').matches)setMobileOpen(v=>!v);else setSidebarCollapsed(v=>!v)};
  const [user, setUser] = useState(null),
    [data, setData] = useState(null),
    [page, setPage] = useState('Overview'),
    [moduleSection,setModuleSection] = useState(''),
    [selectedStore, setStore] = useState('all'),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('All orders'),
    [modal, setModal] = useState(null),
    [selected, setSelected] = useState(null),
    [toast, setToast] = useState(null),
    [connected, setConnected] = useState(false),
    [team, setTeam] = useState([]),
    [pin, setPin] = useState(''),
    [loginId, setLoginId] = useState(''),
    [error, setError] = useState(''),
    [track, setTrack] = useState(new URLSearchParams(location.search).get('code')||''),
    [result, setResult] = useState(null),
    [trackedCode,setTrackedCode]=useState(''),
    [busy, setBusy] = useState(false);
  const store=user?.role==='Owner'?selectedStore:(user?.store||'all');
  const params = new URLSearchParams(location.search),
    upload = params.get('reference'),
    publicView = params.has('track');
  useEffect(() => {
    if (!publicView || !trackedCode) return;
    const timer = setInterval(() => api('public?code=' + encodeURIComponent(trackedCode)).then(setResult).catch(() => {}), 5000);
    return () => clearInterval(timer);
  }, [publicView, trackedCode]);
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
    if (!user||user.mustChangePassword||user.role==='Developer') return;
    return syncWorkspace({load:()=>api('data'),onData:setData,onConnection:setConnected});
  }, [user]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), toast.type==='error'?7000:4500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const notify = (message,type='success') => setToast({message,type});
  async function perform(path, body, done) {
    setBusy(true);
    setError('');
    try {
      const r = await api(path, body);
      if(user&&path!=='logout'&&path!=='login'&&user.role!=='Developer'&&!user.mustChangePassword)void api('data').then(setData).catch(()=>{});
      done?.(r);
      return r;
    } catch (e) {
      setError(e.message);
      notify(e.message,'error');
    } finally {
      setBusy(false);
    }
  }
  const sendWhatsApp=(order,kind='update')=>perform('whatsapp/send',{orderId:order.id,kind},()=>notify('Submitted to WhatsApp'));
  const trackingLookup = <form onSubmit={e => {
    e.preventDefault();
    if(!publicView)setResult(null);
    perform('public?code=' + encodeURIComponent(track), null, response=>{
      const update=()=>{setResult(response);setTrackedCode(track)};
      if(publicView&&document.startViewTransition&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        document.startViewTransition(()=>flushSync(update));
      }else update();
    });
  }}><Field label="Your unique tracking number" placeholder="Your 16-character order code" value={track} onChange={e => setTrack(e.target.value)} required /><button className="primary full" disabled={busy}>Check my order <Icon name="arrow" /></button>{error && <FeedbackMessage>{error}</FeedbackMessage>}</form>;
  const trackForm=<>{trackingLookup}{result && <div className="tracking-result"><span className="eyebrow">CRAFTED WITH CARE</span><h2>{result.garment}</h2><Status value={result.lifecycleStatus||result.status} /><p>{result.store} · Expected {date(result.due)}</p><CustomerJourney key={trackedCode+result.status} status={result.status} garment={result.garment} outfits={result.outfits} history={result.history} customerView/></div>}</>;
  if(params.has('invoice'))return <InvoicePage token={params.get('invoice')}/>;
  if (params.has('offer')) return <PublicOfferPage id={params.get('offer')} />;
  if (upload) return <ReferenceUploadPage user={user} data={data} team={team} pin={pin} setPin={setPin} loginId={loginId} setLoginId={setLoginId} error={error} setError={setError} busy={busy} perform={perform} setUser={setUser} trackForm={trackForm} upload={upload} notify={notify} toast={toast} />;
  if (publicView) return <PublicTrackingPage result={result} trackedCode={trackedCode} trackingLookup={trackingLookup} user={user} data={data} team={team} pin={pin} setPin={setPin} loginId={loginId} setLoginId={setLoginId} error={error} setError={setError} busy={busy} perform={perform} setUser={setUser} trackForm={trackForm} upload={upload} notify={notify} toast={toast} />;
  if (!user) return <LoginPage user={user} data={data} team={team} pin={pin} setPin={setPin} loginId={loginId} setLoginId={setLoginId} error={error} setError={setError} busy={busy} perform={perform} setUser={setUser} trackForm={trackForm} upload={upload} notify={notify} toast={toast} />;
  if(user?.mustChangePassword)return <RequiredPasswordChange user={user} onChanged={setUser} onLogout={()=>{setUser(null);setData(null)}}/>;
  if(user?.role==='Developer')return <DeveloperPage user={user} setUser={setUser} setData={setData}/>;
  if (!data) return <div className="loading"><Brand /><p>Opening your atelier…</p></div>;
  const isManager = ['Owner', 'Cashier'].includes(user.role),
    isOwner = user.role === 'Owner';
  const orders = data.orders.filter(o => (store === 'all' || o.store === store) && matchesOrderSearch(o,search,data.stores.find(s=>s.id===o.store)?.name));
  const active = orders.filter(o => o.status !== 'Delivered'),
    approvals = orders.filter(o => o.status === 'Awaiting approval'),
    ready = orders.filter(o => o.status === 'Ready for delivery'),
    balance = orders.reduce((s, o) => s + o.amount - o.paid, 0);
  const nav = [['WORKSPACE', [['Overview', 'grid'], ['Orders', 'orders'], ['Quotations', 'bill'], ['Customers', 'users'], ['Billing & payments', 'wallet']]], ['MANAGEMENT', [['Stores', 'store'], ['Attendance', 'users'], ['Karigar order payments', 'wallet'], ['Expenses', 'wallet'], ['Team & access', 'users'], ['Ledgers','wallet'], ['Offers & campaigns', 'tag']]]];
  const openOrder = o => {
      setSelected(o.id);
      setModal('order');
      setError('');
    },
    current = data.orders.find(o => o.id === selected);
  const table = (rows, compact = false, emptyMessage = 'No orders here yet. Create a quotation to begin.') => <div className="table-wrap"><table><thead><tr><th>ORDER / CUSTOMER</th><th>GARMENT</th><th>STORE</th><th>STATUS</th><th>DELIVERY</th>{!compact && !['Tailor','Karigar'].includes(user.role) && <th>{page==='Quotations'?'QUOTATION AMOUNT':'AMOUNT'}</th>}<th /></tr></thead><tbody>{rows.map(o => <tr key={o.id} className={'urgency-row '+(deliveryUrgency(o.due,o.status==='Delivered')?.tone||'')} onClick={() => openOrder(o)} tabIndex="0" onKeyDown={e => e.key === 'Enter' && openOrder(o)}><td><div className="customer-cell"><span className={'avatar color-' + o.customer.length % 4}>{o.customer.split(' ').map(n => n[0]).slice(0, 2).join('')}</span><div><strong>{o.customer}</strong><small>#{o.id}</small></div></div></td><td>{o.garment}</td><td><span className="store-label">{data.stores.find(s => s.id === o.store)?.name}</span></td><td>{page==='Quotations'?<span className="role-pill">{o.invoice?'Billed · locked':'Awaiting billing'}</span>:<Status value={o.lifecycleStatus||o.status}/>}</td><td className="date-cell"><DeliveryMark due={o.due} completed={o.status==='Delivered'}/></td>{!compact && !['Tailor','Karigar'].includes(user.role) && <td><strong>{money(page==='Quotations'?(o.quotationAmount??o.amount):o.amount)}</strong></td>}<td><Icon name="chevron" size={16} /></td></tr>)}</tbody></table>{!rows.length && <div className="empty">{emptyMessage}</div>}</div>;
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
    moduleSection,
    openModule:(target,section='')=>{setModuleSection(section);setPage(target)},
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
  return <WorkspaceContext.Provider value={workspace}><div className={'app-shell '+(sidebarCollapsed?'sidebar-compact ':'')+(mobileOpen?'mobile-nav-open':'')}><button className="sidebar-backdrop" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/><aside id="workspace-navigation" className="sidebar" inert={isMobile&&!mobileOpen}><div className="sidebar-brand"><Brand /></div><div className="sidebar-scroll"><div className="workspace-label"><span className="workspace-icon"><Icon name="store" size={17} /></span><div>Atelier workspace<small>{isOwner ? 'Owner workspace' : user.role + ' workspace'}</small></div><Icon name="down" size={14} /></div><nav>{nav.map(([title, items]) => <div className="nav-group" key={title}><button className="nav-group-toggle" aria-label={title==='WORKSPACE'?'Toggle Workspace category':'Toggle Management category'} aria-expanded={!collapsedGroups[title]} onClick={()=>setCollapsedGroups(previous=>({...previous,[title]:!previous[title]}))}><span>{title}</span><Icon name="chevron" size={13}/></button><div className="nav-group-content" hidden={!!collapsedGroups[title]&&!(sidebarCollapsed&&!isMobile)}>{items.filter(([n]) => (n!=='Karigar order payments'||isOwner) && (!['Tailor','Karigar'].includes(user.role)||!['Customers','Quotations'].includes(n)) && (isManager || !['Billing & payments', 'Stores', 'Attendance', 'Expenses', 'Team & access', 'Offers & campaigns'].includes(n))).map(([n, icon]) => <button key={n} title={n} aria-label={n} style={n==='Ledgers'?{fontWeight:400}:undefined} className={page === n ? 'nav-item active' : 'nav-item'} onClick={() => {
              setModuleSection('');setPage(n);setMobileOpen(false);
              setSearch('');
              setFilter('All orders');
            }}><Icon name={icon} size={19} /><span className="nav-label">{n}</span>{n === 'Quotations' && approvals.length > 0 && <b>{approvals.length}</b>}</button>)}</div></div>)}</nav><div className="sidebar-bottom"><button className="profile" aria-label="Your profile" title={user.name} onClick={() => setModal('profile')}><span className="avatar owner">{user.name[0]}</span><div><strong>{user.name}</strong><small>{user.role} · Anand’s Atelier</small></div><Icon name="down" size={14} /></button></div></div></aside>
<div className="main-shell"><header className="topbar"><button className="navigation-toggle icon-button" aria-label="Toggle navigation" aria-controls="workspace-navigation" aria-expanded={isMobile?mobileOpen:!sidebarCollapsed} onClick={toggleSidebar}><Icon name="panel" size={19}/></button><div className="breadcrumb">Workspace <Icon name="chevron" size={13} /><strong style={page==='Ledgers'?{fontWeight:400}:undefined}>{page}</strong></div><div className="top-actions"><button className="public-link" onClick={() => setModal('tracking')}><Icon name="link" size={16} />Customer tracking</button><span className={'live ' + (!connected ? 'offline' : '')}><i />{connected ? 'Live workspace' : 'Reconnecting'}</span><button className="notification icon-button" onClick={() => setModal('notifications')} aria-label="Notifications"><Icon name="bell" /><i /></button><button className="avatar owner small-avatar" aria-label="Your profile" onClick={() => setModal('profile')}>{user.name[0]}</button></div></header><main><div className="page-heading"><div><div className="eyebrow">YOUR ATELIER, AT A GLANCE</div><h1 style={page==='Ledgers'?{fontWeight:400}:undefined}>{page === 'Overview' ? `Good morning, ${user.name.split(' ')[0]}.` : page}<span className="heading-dot">{page === 'Overview' ? '✧' : ''}</span></h1><p>{page === 'Overview' ? "A new day of beautiful possibilities. Here’s how your atelier is doing." : 'Thoughtfully organised. Beautifully in sync.'}</p></div><div className="page-actions"><Select className="store-select" aria-label="Filter by store" value={store} onChange={e => setStore(e.target.value)}>{isOwner&&<option value="all">All stores</option>}{data.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>{page === 'Quotations' && !['Tailor','Karigar'].includes(user.role) && <button className="primary" onClick={() => {
                setError('');
                setModal('new');
              }}><Icon name="plus" size={18} />New quotation</button>}</div></div>
{page === 'Overview' && <OverviewPage />}
{(page==='Orders'||(page==='Quotations'&&!['Tailor','Karigar'].includes(user.role))) && <OrdersPage />}
{page === 'Customers' && !['Tailor','Karigar'].includes(user.role) && <CustomersPage />}
{page === 'Billing & payments' && <BillingPage />}
{page === 'Stores' && <StoresPage />}
{page === 'Attendance' && isManager && <AttendancePage />}
{page === 'Karigar order payments' && isOwner && <KarigarPaymentsPage />}
{page === 'Expenses' && isManager && <ExpensesPage />}
{page === 'Team & access' && <TeamPage />}
{page === 'Offers & campaigns' && <OffersPage />}
{page === 'Ledgers' && <StaffLedgerPage/>}
</main></div>
<LoginApprovalsNotice key={user.id}/>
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

{modal==='whatsapp'&&data.stores.some(s=>s.id===selected)&&<WhatsAppDialog/>}
{modal==='shareOffer'&&data.offers.some(o=>o.id===selected)&&<ShareOfferDialog/>}
{modal === 'profile' && <ProfileDialog />}
{toast && <FeedbackToast key={toast.message+toast.type} {...toast} onClose={()=>setToast(null)}/>}
</div></WorkspaceContext.Provider>;
}

