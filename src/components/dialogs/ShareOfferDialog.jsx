import {FeedbackMessage} from '../common/Feedback';
import {useWorkspace} from '../../context/WorkspaceContext';
import {Icon,Modal} from '../ui';
export default function ShareOfferDialog(){
 const {data,selected,setModal,perform,notify,busy,error}=useWorkspace(),offer=data.offers.find(o=>o.id===selected);
 const customers=new Set(data.orders.filter(o=>o.phone&&(offer.store==='all'||o.store===offer.store)).map(o=>o.phone.replace(/\D/g,'')));
 return <Modal title="Share offer with all customers" onClose={()=>setModal(null)}><p className="modal-intro">Queue {offer.title} for all {customers.size} customer numbers, including past and current customers. Duplicate numbers receive one message. Sending uses each customer’s store connection.</p><p className="finance-hint">Messages are paced and retained in the outbox while a store is offline. WhatsApp may still limit or restrict an account; delivery is not guaranteed.</p>{error&&<FeedbackMessage>{error}</FeedbackMessage>}<button className="primary full" disabled={busy||!customers.size} onClick={()=>perform('whatsapp/send',{offerId:offer.id,audience:'all'},result=>{notify(`${result.queued} recipients queued`);setModal(null)})}><Icon name="whatsapp" size={17}/>Send to all customers</button></Modal>;
}
