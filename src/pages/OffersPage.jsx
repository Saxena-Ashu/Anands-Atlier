import { useWorkspace } from '../context/WorkspaceContext';
import { Icon } from '../components/ui';
import { date } from '../lib/format';

// Styles stay with the page that owns them.
const pageStyles = `
.campaign-banner {
  display:flex;
  align-items:center;
  gap:25px;
  padding:35px;
  background:#eeede1;
  border:1px solid #e5e1cf;
  border-radius:9px;
  margin-bottom:26px;
  color:#9c9563}
.campaign-banner h2 {
  font-size:27px;
  color:#636746;
  margin:10px 0}
.campaign-banner p {
  font-size:14px}
.campaign-banner button {
  margin-left:auto}
.offer-grid {
  display:grid;
  grid-template-columns:repeat(3,1fr);
  gap:22px}
.offer-card {
  padding:25px}
.offer-card>img {
  width:100%;
  height:180px;
  object-fit:cover;
  margin-bottom:20px;
  border-radius:5px}
.offer-card h2 {
  font-size:25px;
  margin:12px 0}
.offer-card p {
  font-size:15px}
.offer-card small {
  margin:15px 0}
.offer-card button {
  margin-top:12px}
.offer-grid>.empty {
  grid-column:1/-1}

@media(max-width:1000px) {
  .campaign-banner {
  padding:25px;
  flex-wrap:wrap}
.campaign-banner>svg {
  display:none}
.campaign-banner button {
  margin-left:0}
}

@media(max-width:700px) {
  .campaign-banner h2 {
  font-size:24px}
.campaign-banner p {
  font-size:12px}
}
`;
export default function OffersPage() {
  const {
    data,
    setSelected,
    setModal
  } = useWorkspace();
  return <><style>{pageStyles}</style><><section className="campaign-banner"><Icon name="tag" size={40} /><div><span className="eyebrow">GIVE THEM SOMETHING TO LOOK FORWARD TO</span><h2>A thoughtful offer. A lasting connection.</h2><p>Create seasonal offers and share a little joy on WhatsApp.</p></div><button className="primary" onClick={() => setModal('offer')}><Icon name="plus" size={17} />Create offer</button></section><div className="offer-grid">{data.offers.length ? data.offers.map(o => <section className="panel offer-card" key={o.id}>{o.image && <img src={o.image} alt={o.title} />}<span className="eyebrow">ATELIER EXCLUSIVES</span><h2>{o.title}</h2><p>{o.description}</p><small>Valid until {date(o.until)}</small><button className="whatsapp-button" onClick={()=>{setSelected(o.id);setModal('shareOffer')}}><Icon name="whatsapp" size={18} />Share on WhatsApp</button></section>) : <div className="empty panel"><Icon name="tag" size={36} /><h2>Your next beautiful campaign starts here.</h2><p>Create your first offer to share with your customers.</p><button className="secondary" onClick={() => setModal('offer')}>Create an offer <Icon name="plus" size={16} /></button></div>}</div></></>;
}
