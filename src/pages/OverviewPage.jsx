import { useWorkspace } from '../context/WorkspaceContext';
import { Icon } from '../components/ui';
import { money } from '../lib/format';

// Styles stay with the page that owns them.
const pageStyles = `
.hero-banner {
  height:237px;
  position:relative;
  overflow:hidden;
  border-radius:9px;
  background:#eeede3;
  border:1px solid #e3e1d4;
  margin-bottom:23px;
  display:flex}
.hero-copy {
  position:relative;
  z-index:2;
  padding:27px 31px;
  width:58%;
  background:linear-gradient(90deg,#eeede3 80%,#eeede300)}
.hero-copy .eyebrow {
  font-size:11px;
  letter-spacing:1.6px;
  color:#96906b}
.hero-copy h2 {
  font-size:30px;
  line-height:1.18;
  margin:12px 0;
  letter-spacing:-.4px;
  color:#53553d}
.hero-copy p {
  font-size:12px;
  color:#8c8d7a;
  line-height:1.75}
.hero-copy button {
  display:flex;
  align-items:center;
  gap:12px;
  margin-top:13px;
  padding:0;
  font-size:12px;
  color:#6e704c}
.hero-visual {
  position:absolute;
  inset:0 0 0 48%;
  background:radial-gradient(ellipse at 60% 60%,#ddd5bd,#e9e4d6 65%,#eeede3);
  overflow:hidden}
.fabric {
  position:absolute;
  box-shadow:0 18px 25px #635b4140;
  border-radius:45% 10% 15% 30%;
  background:repeating-linear-gradient(87deg,#fff1 0 1px,#27291608 1px 3px),linear-gradient(120deg,#c9be9a,#f2ead2 25%,#d8cba5 40%,#e9dcbc 50%,#b6a987 70%,#eee1bf);
  width:400px;
  height:190px;
  transform:rotate(-25deg);
  right:-52px;
  top:-42px}
.fabric-two {
  background:repeating-linear-gradient(85deg,#fff1 0 1px,#27291608 1px 3px),linear-gradient(100deg,#73745a,#aaab8a 25%,#67694e 45%,#939577 60%,#bdc0a2 80%,#797d5f);
  top:51px;
  right:-130px;
  transform:rotate(-29deg);
  border-radius:35% 0 0 20%;
  height:230px;
  width:460px}
.fabric-three {
  top:183px;
  right:-50px;
  transform:rotate(-18deg);
  height:135px;
  width:480px;
  background:repeating-linear-gradient(85deg,#fff1 0 1px,#0001 1px 3px),linear-gradient(100deg,#bcb499,#e1d9bd 25%,#a9a185 50%,#eee6cb 70%,#cfc4a7)}
.thread {
  position:absolute;
  width:52px;
  height:82px;
  left:150px;
  top:125px;
  transform:rotate(24deg);
  background:repeating-linear-gradient(0deg,#b09d71 0 1px,#d9c596 1px 2px);
  box-shadow:8px 10px 12px #51492f30;
  border-radius:8px}
.thread:before,.thread:after {
  content:'';
  position:absolute;
  left:-5px;
  right:-5px;
  height:10px;
  border-radius:50%;
  background:#b7a17c;
  border:3px solid #d4c3a1}
.thread:before {
  top:-5px}
.thread:after {
  bottom:-5px}
.tape {
  position:absolute;
  white-space:nowrap;
  bottom:33px;
  right:74px;
  font:10px Georgia;
  color:#615a3c;
  padding:10px 5px;
  background:#e9dcaf;
  transform:rotate(-27deg);
  box-shadow:0 4px 4px #0002;
  letter-spacing:2px}
.hero-seal {
  position:absolute;
  right:27px;
  top:23px;
  width:94px;
  height:94px;
  border:1px solid #aaa17d80;
  border-radius:50%;
  background:#f5f0debb;
  text-align:center;
  padding-top:22px;
  font-size:11px;
  letter-spacing:1.8px;
  color:#7d7857;
  transform:rotate(10deg);
  outline:1px solid #b2a98888;
  outline-offset:4px}
.hero-seal b {
  display:block;
  font:italic 17px Georgia;
  letter-spacing:0;
  margin:3px}
.hero-seal span {
  display:block;
  font-size:11px;
  letter-spacing:1.2px}
.hero-label {
  position:absolute;
  bottom:15px;
  right:20px;
  display:flex;
  align-items:center;
  gap:6px;
  font-size:11px;
  letter-spacing:1.6px;
  color:#f8f5e9;
  background:#74765caa;
  padding:6px 8px;
  border-radius:3px}
.hero-label i {
  width:4px;
  height:4px;
  background:#ece9d7;
  border-radius:50%}
.metrics {
  display:grid;
  grid-template-columns:repeat(4,1fr);
  gap:16px;
  margin-bottom:26px}
.metric {
  background:#fffefa;
  border:1px solid #e8e6dd;
  border-radius:7px;
  padding:16px 17px;
  text-align:left;
  min-width:0}
.metric:hover {
  transform:translateY(-2px)}
.metric>div {
  display:flex;
  align-items:center;
  justify-content:space-between;
  font-size:14px;
  color:#787b6c}
.metric-icon {
  width:31px;
  height:31px;
  border-radius:7px;
  display:grid;
  place-items:center}
.metric-icon.olive {
  background:#f0efe4}
.metric-icon.amber,.attention-icon.amber {
  background:#f7f0df}
.metric-icon.green {
  background:#edf2e8}
.metric-icon.rose,.attention-icon.rose {
  background:#f6ede6}
.metric>strong {
  display:block;
  font-size:29px;
  letter-spacing:-.7px;
  margin:9px 0 17px;
  color:#3f4436}
.metric footer {
  display:flex;
  justify-content:space-between;
  gap:5px;
  align-items:center;
  font-size:11px;
  color:#a0a093}
.metric footer b {
  font-size:11px;
  font-weight:400;
  white-space:nowrap}
.dashboard-columns {
  display:grid;
  grid-template-columns:minmax(0,1fr) 278px;
  gap:22px;
  align-items:start}
.right-column {
  display:grid;
  gap:18px}
.right-column .section-heading {
  padding:17px 18px}
.right-column .section-heading h2 {
  font-size:17px}
.attention-count {
  font-size:11px;
  padding:4px 6px;
  border-radius:4px;
  background:#f5eedb;
  color:#ae9256}
.attention-item {
  display:flex;
  gap:11px;
  margin:0 18px;
  padding:14px 0;
  border-top:1px solid #eeece4}
.attention-icon {
  width:31px;
  height:31px;
  display:grid;
  place-items:center;
  border-radius:6px;
  flex-shrink:0}
.attention-item strong {
  font-size:12px;
  color:#626752}
.attention-item p {
  font-size:11px;
  margin-top:5px}
.attention-item button {
  display:flex;
  gap:6px;
  align-items:center;
  font-size:11px;
  color:#a29969;
  padding:0;
  margin-top:8px}
.activity-item {
  display:flex;
  gap:11px;
  padding:0 20px 16px;
  position:relative}
.activity-dot {
  width:6px;
  height:6px;
  border-radius:50%;
  background:#a29b6c;
  flex-shrink:0;
  margin-top:4px;
  box-shadow:0 0 0 4px #f6f4e9}
.activity-item:not(:nth-last-child(2)):after {
  content:'';
  position:absolute;
  left:22.5px;
  top:12px;
  height:calc(100% - 12px);
  width:1px;
  background:#efeee5}
.activity-item p {
  font-size:11px;
  color:#777c6c}
.activity-item small {
  font-size:11px;
  margin-top:5px;
  color:#b0b0a2}
.dot-1 {
  background:#a8926e}
.dot-2 {
  background:#94a58a}
.activity footer {
  border-top:1px solid #eeece4;
  padding:11px 18px;
  display:flex;
  align-items:center;
  justify-content:space-between;
  font-size:11px;
  color:#a6a78e;
  background:#fcfbf6}
.stores-summary {
  margin-top:9px}
.stores-summary>.section-heading {
  padding:22px 0 17px}
.store-cards {
  display:grid;
  grid-template-columns:repeat(3,1fr);
  gap:16px}
.store-card {
  display:flex;
  gap:12px;
  text-align:left;
  align-items:center;
  background:#fffefa;
  border:1px solid #e8e6dd;
  border-radius:7px;
  padding:16px;
  min-width:0}
.store-card:hover {
  background:#f4f3eb}
.store-art {
  width:48px;
  height:59px;
  display:grid;
  place-items:center;
  border-radius:5px;
  flex-shrink:0}
.store-card h3 {
  font:13px Georgia,serif;
  display:flex;
  align-items:center;
  gap:8px}
.store-card p {
  font-size:11px;
  margin-top:5px}
.store-card small {
  font-size:11px;
  margin-top:9px}
.store-card small span {
  margin:0 6px}
.store-card>svg {
  margin-left:auto;
  color:#b0b09e}

@media(min-width:1500px) {
  .hero-banner {
  height:258px}
.hero-copy {
  padding:30px 34px}
.hero-copy h2 {
  font-size:34px}
.hero-copy p {
  font-size:14px}
.dashboard-columns {
  grid-template-columns:minmax(0,1fr) 310px}
.metric {
  padding:20px}
.metric footer {
  font-size:11px}
.orders-panel td {
  padding-block:18px}
.orders-panel th {
  font-size:11px}
.orders-panel td,.orders-panel td strong {
  font-size:14px}
.orders-panel .status {
  font-size:11px}
.attention-item {
  padding-block:18px}
.activity-item {
  padding-bottom:19px}
.store-card {
  padding:20px}
.store-card h3 {
  font-size:15px}
.store-card p {
  font-size:11px}
.store-card small {
  font-size:11px}
}

@media(max-width:1200px) {
  .dashboard-columns {
  grid-template-columns:minmax(0,1fr) 245px;
  gap:15px}
.right-column .section-heading h2 {
  font-size:15px}
.metric {
  padding:14px 12px}
.metric footer {
  flex-direction:column;
  align-items:flex-start;
  gap:6px}
.metric>strong {
  margin-bottom:12px}
.store-card {
  padding:12px;
  gap:9px}
.store-art {
  width:35px}
}

@media(max-width:1000px) {
  .dashboard-columns {
  grid-template-columns:1fr}
.right-column {
  grid-template-columns:1fr 1fr}
.store-cards {
  grid-template-columns:1fr}
.store-card .store-art {
  height:44px;
  width:44px}
.store-card {
  padding:15px}
.store-card p {
  display:none}
.hero-copy {
  width:65%;
  padding:25px}
.hero-copy h2 {
  font-size:28px}
.hero-copy .eyebrow {
  font-size:11px}
.hero-visual {
  left:42%}
.hero-seal {
  right:18px;
  width:75px;
  height:75px;
  font-size:11px;
  padding-top:15px}
.hero-seal b {
  font-size:15px}
.hero-copy p {
  font-size:11px}
.metrics {
  gap:10px}
.metric>div {
  font-size:11px}
.metric-icon {
  width:26px;
  height:26px}
.metric>strong {
  font-size:25px}
}

@media(max-width:700px) {
  .hero-banner {
  height:220px;
  margin-bottom:16px}
.hero-copy {
  padding:23px 18px;
  width:79%}
.hero-copy h2 {
  font-size:26px;
  margin:14px 0}
.hero-copy p {
  font-size:11px}
.hero-copy .eyebrow {
  font-size:11px;
  letter-spacing:.9px}
.hero-copy button {
  font-size:11px;
  margin-top:15px}
.hero-visual {
  left:51%;
  opacity:.9}
.hero-seal {
  display:none}
.thread {
  left:70px}
.hero-label {
  font-size:11px;
  padding:5px;
  bottom:10px;
  right:10px}
.metrics {
  grid-template-columns:1fr 1fr;
  margin-bottom:18px;
  gap:10px}
.metric {
  padding:14px}
.metric>div {
  font-size:12px}
.metric>strong {
  font-size:27px;
  margin:8px 0 14px}
.metric footer {
  flex-direction:row;
  font-size:11px}
.metric footer b {
  font-size:11px}
.dashboard-columns {
  gap:16px}
.right-column {
  grid-template-columns:1fr}
.right-column .section-heading h2 {
  font-size:19px}
.attention-item {
  padding-block:18px}
.attention-item strong {
  font-size:15px}
.attention-item p {
  font-size:12px}
.attention-item button {
  font-size:12px}
.activity-item p {
  font-size:14px}
.activity-item small {
  font-size:11px}
.activity-item {
  padding-bottom:20px}
.stores-summary>.section-heading {
  padding-top:25px}
.store-card {
  padding:17px}
.store-card h3 {
  font-size:17px}
.store-card small {
  font-size:11px}
.store-card p {
  display:block;
  font-size:12px}
.store-art {
  height:63px!important;
  width:53px!important}
}
`;
export default function OverviewPage() {
  const {
    data,
    filter,
    setFilter,
    orders,
    active,
    approvals,
    ready,
    balance,
    table,
    setPage,
    setStore
  } = useWorkspace();
  return <><style>{pageStyles}</style><><section className="hero-banner"><div className="hero-copy"><span className="eyebrow">THE BIG PICTURE, BEAUTIFULLY CONNECTED</span><h2>Three stores. One atelier.<br />Endless possibilities.</h2><p>Every measurement, every milestone, every perfect fit.<br />Your entire atelier, working in harmony.</p><button onClick={() => setPage('Stores')}>Explore your stores <Icon name="arrow" size={17} /></button></div><div className="hero-visual"><div className="fabric fabric-one" /><div className="fabric fabric-two" /><div className="fabric fabric-three" /><div className="thread"><div /><span /></div><div className="tape">120 ── 121 ── 122 ── 123 ── 124 ── 125</div><span className="hero-seal">THE ART OF<br /><b>perfect fit</b><span>ANAND’S ATELIER</span></span></div><div className="hero-label"><i />ALL STORES. ONE VISION.</div></section>
<div className="metrics">{[{
          label: 'Active orders',
          value: active.length,
          icon: 'orders',
          foot: 'Across your atelier',
          trend: 'In progress',
          tone: 'olive'
        }, {
          label: 'Awaiting approval',
          value: approvals.length,
          icon: 'clock',
          foot: 'Quotations to review',
          trend: 'Review now',
          tone: 'amber',
          click: () => setPage('Quotations')
        }, {
          label: 'Ready for delivery',
          value: ready.length,
          icon: 'check',
          foot: 'Ready for a perfect moment',
          trend: 'View orders',
          tone: 'green',
          click: () => {
            setPage('Orders');
            setFilter('Ready for delivery');
          }
        }, {
          label: 'Outstanding balance',
          value: money(balance),
          icon: 'wallet',
          foot: 'Pending customer payments',
          trend: 'View billing',
          tone: 'rose',
          click: () => setPage('Billing & payments')
        }].map(m => <button className="metric" key={m.label} onClick={m.click || (() => setPage('Orders'))}><div><span>{m.label}</span><span className={'metric-icon ' + m.tone}><Icon name={m.icon} size={19} /></span></div><strong>{m.value}</strong><footer><span>{m.foot}</span><b className={m.tone}>{m.trend} {m.click && '↗'}</b></footer></button>)}</div>
<div className="dashboard-columns"><section className="panel orders-panel"><div className="section-heading"><div><h2>Orders in the making <span className="count">{active.length}</span></h2><p>A little care at every stage of the journey.</p></div><button className="text-button" onClick={() => setPage('Orders')}>View all orders <Icon name="arrow" size={16} /></button></div><div className="order-tabs">{['All orders', 'Awaiting approval', 'In stitching', 'Ready for delivery'].map(t => <button className={filter === t ? 'selected' : ''} key={t} onClick={() => setFilter(t)}>{t === 'Awaiting approval' ? 'Pending approval' : t}{t === 'All orders' && <span>{orders.length}</span>}</button>)}<button className="tab-search" aria-label="Search orders" onClick={() => setPage('Orders')}><Icon name="search" size={17} /></button></div>{table(orders.filter(o => filter === 'All orders' || o.status === filter).slice(0, 5), true)}<div className="table-footer"><span>Showing up to 5 of {orders.length} orders</span><span><i className="tiny-live" /> Updates as your team works</span></div></section>
<aside className="right-column"><section className="panel attention"><div className="section-heading"><h2>Needs your attention</h2><span className="attention-count">{approvals.length}</span></div><div className="attention-item"><span className="attention-icon amber"><Icon name="bill" /></span><div><strong>{approvals.length} quotations to approve</strong><p>Let’s get the next creation started.</p><button onClick={() => setPage('Quotations')}>Review quotations <Icon name="arrow" size={15} /></button></div></div><div className="attention-item"><span className="attention-icon rose"><Icon name="wallet" /></span><div><strong>{orders.filter(o => o.amount > o.paid).length} pending payments</strong><p>A friendly reminder goes a long way.</p><button onClick={() => setPage('Billing & payments')}>Send reminders <Icon name="arrow" size={15} /></button></div></div></section><section className="panel activity"><div className="section-heading"><h2>Atelier activity</h2><span className="live-dot" /></div>{data.activity.slice(0, 3).map((a, i) => <div className="activity-item" key={i}><span className={'activity-dot dot-' + i} /><div><p>{a.text}</p><small>{i === 0 ? 'Just now' : i === 1 ? 'A little earlier' : 'Today'}</small></div></div>)}<footer>Every detail, in sync. <Icon name="check" size={14} /></footer></section></aside></div>
<section className="stores-summary"><div className="section-heading"><div><h2>Your stores, connected</h2><p>One standard of excellence. Every location.</p></div><button className="text-button" onClick={() => setPage('Stores')}>Manage stores <Icon name="arrow" size={16} /></button></div><div className="store-cards">{data.stores.map((s, i) => <button className="store-card" key={s.id} onClick={() => {
            setStore(s.id);
            setPage('Orders');
          }}><span className={'store-art art-' + i}><Icon name="store" size={25} /></span><div><h3>{s.name} <span className="tiny-live" /></h3><p>{s.address}</p><small>{data.orders.filter(o => o.store === s.id && o.status !== 'Delivered').length} active orders <span>·</span> {data.employees.filter(e => e.store === s.id).length} team members</small></div><Icon name="chevron" size={17} /></button>)}</div></section></></>;
}
