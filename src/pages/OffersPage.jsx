import {useState} from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Icon,Modal } from '../components/ui';
import {FeedbackMessage} from '../components/common/Feedback';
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
.offer-dates{display:grid;gap:6px;margin:16px 0;font-size:13px}
.offer-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.offer-actions .offer-delete{display:flex;align-items:center;gap:6px;color:#ad4c40;border:1px solid #e6c7c1;border-radius:6px;padding:10px 13px;min-height:42px}
.offer-delete-actions{display:flex;justify-content:flex-end;gap:12px;margin-top:24px;flex-wrap:wrap}
.offer-delete-actions .confirm-delete{background:#ad4c40;border-color:#ad4c40;color:#fff}
.offer-card button {
  margin-top:12px}
.offer-grid>.empty {
  grid-column:1/-1}

@media(max-width:1000px) {
  .offer-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .campaign-banner {
  padding:25px;
  flex-wrap:wrap}
.campaign-banner>svg {
  display:none}
.campaign-banner button {
  margin-left:0}
}

@media(max-width:700px) {
  .offer-grid{grid-template-columns:minmax(0,1fr)}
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
    setModal,
    perform,notify,busy,error,setError
  } = useWorkspace();
  const [deleting,setDeleting]=useState(null);
  return <><style>{pageStyles}</style><><section className="campaign-banner"><Icon name="tag" size={40} /><div><span className="eyebrow">GIVE THEM SOMETHING TO LOOK FORWARD TO</span><h2>A thoughtful offer. A lasting connection.</h2><p>Create seasonal offers and share a little joy on WhatsApp.</p></div><button className="primary" onClick={() => setModal('offer')}><Icon name="plus" size={17} />Create offer</button></section><div className="offer-grid">{data.offers.length ? data.offers.map(o => <section className="panel offer-card" key={o.id}>{o.image && <img src={o.image} alt={o.title} />}<span className="eyebrow">ATELIER EXCLUSIVES</span><h2>{o.title}</h2><p>{o.description}</p><div className="offer-dates"><span>Created <time dateTime={o.created}>{o.created&&Number.isFinite(Date.parse(o.created))?new Date(o.created).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}):'Date unavailable'}</time></span><span>Valid until {date(o.until)}</span></div><div className="offer-actions"><button className="whatsapp-button" onClick={()=>{setSelected(o.id);setModal('shareOffer')}}><Icon name="whatsapp" size={18} />Share on WhatsApp</button><button className="offer-delete" disabled={busy} onClick={()=>{setError('');setDeleting(o)}} aria-label={'Delete offer '+o.title}><Icon name="trash" size={16}/>Delete</button></div></section>) : <div className="empty panel"><Icon name="tag" size={36} /><h2>Your next beautiful campaign starts here.</h2><p>Create your first offer to share with your customers.</p><button className="secondary" onClick={() => setModal('offer')}>Create an offer <Icon name="plus" size={16} /></button></div>}</div>{deleting&&<Modal title="Delete offer?" onClose={()=>{if(!busy)setDeleting(null)}}><p className="modal-intro">Delete “{deleting.title}”? Its public offer link will stop working, and messages that have not started sending will be cancelled. Messages already sent cannot be recalled.</p>{error&&<FeedbackMessage>{error}</FeedbackMessage>}<div className="offer-delete-actions"><button className="secondary" disabled={busy} onClick={()=>setDeleting(null)}>Keep offer</button><button className="primary confirm-delete" disabled={busy} onClick={()=>perform('offers/delete',{id:deleting.id},()=>{setDeleting(null);notify('Offer deleted')})}><Icon name="trash" size={16}/>{busy?'Deleting…':'Delete offer'}</button></div></Modal>}</></>;
}
