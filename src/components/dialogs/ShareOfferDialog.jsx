import {FeedbackMessage} from '../common/Feedback';
import Select from '../common/Select';
import { useState } from 'react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Field,Icon,Modal } from '../ui';
export default function ShareOfferDialog(){
  const {data,selected,setModal,perform,notify,busy,error}=useWorkspace();
  const offer=data.offers.find(o=>o.id===selected);
  const stores=data.stores.filter(s=>offer.store==='all'||offer.store===s.id);
  const [store,setStore]=useState(stores[0]?.id||'');
  const customers=[...new Map(data.orders.filter(o=>o.store===store&&o.phone).map(o=>[o.phone.replace(/\D/g,''),o])).values()];
  return <Modal title="Share this offer" onClose={()=>setModal(null)}><p className="modal-intro">Send {offer.title} from the customer’s store WhatsApp number.</p><form onSubmit={e=>{e.preventDefault();perform('whatsapp/send',{offerId:offer.id,store,phone:new FormData(e.currentTarget).get('phone')},()=>{notify('Offer submitted to WhatsApp');setModal(null)})}}><Field label="Sending store"><Select value={store} onChange={e=>setStore(e.target.value)} required>{stores.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field><Field label="Customer"><Select key={store} name="phone" required defaultValue=""><option value="">{customers.length?'Choose a customer':'No customer WhatsApp numbers in this store'}</option>{customers.map(o=><option key={o.phone} value={o.phone}>{o.customer} · {o.phone}</option>)}</Select></Field>{error&&<FeedbackMessage>{error}</FeedbackMessage>}<button className="primary full" disabled={busy||!customers.length}><Icon name="whatsapp" size={17}/>Send WhatsApp offer</button></form></Modal>;
}
