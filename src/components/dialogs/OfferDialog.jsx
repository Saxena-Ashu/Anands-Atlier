import {useEffect,useState} from 'react';
import Select from '../common/Select';
import {FeedbackMessage} from '../common/Feedback';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Icon, Field, Modal } from '../ui';
export default function OfferDialog() {
  const {
    error,
    setError,
    busy,
    perform,
    notify,
    setModal,
    data,
    user
  } = useWorkspace();
  useEffect(()=>setError(''),[setError]);
  const [requestId]=useState(()=>crypto.randomUUID());
  const saved=result=>{setModal(null);notify(`Offer created · ${result.queued} customer numbers queued for WhatsApp`)};
  return <Modal title="Share a little atelier joy." onClose={() => setModal(null)}><form onSubmit={e => {
      e.preventDefault();
      const f = e.currentTarget;
      const values = {...Object.fromEntries(new FormData(f)),requestId};
      delete values.image;
      const image = f.elements.image.files[0];
      if (image) {
        if (image.size > 4 * 1024 * 1024) {
          setError('Choose an image under 4 MB');
          return;
        }
        const r = new FileReader();
        r.onload = () => perform('offers', {
          ...values,
          image: r.result
        }, saved);
        r.readAsDataURL(image);
      } else perform('offers', values, saved);
    }}><Field label="Send to store (optional)"><Select name="store" defaultValue={user.role==='Owner'?'':user.store} disabled={user.role!=='Owner'}>{user.role==='Owner'&&<option value="">All stores — no store selected</option>}{data.stores.map(store=><option key={store.id} value={store.id}>{store.name}</option>)}</Select></Field><p className="finance-hint">Creating this offer automatically queues WhatsApp messages for all past and current customers in the selected store, or all stores when none is selected. Duplicate numbers receive one message.</p><Field label="Offer title" name="title" placeholder="A festive fit, just for you" required /><Field label="Offer details"><textarea name="description" rows="4" placeholder="Tell customers what makes this offer special…" required /></Field><Field label="Valid until" name="until" type="date" required /><Field label="Offer artwork (optional)"><input type="file" name="image" accept="image/png,image/jpeg,image/webp" /></Field>{error && <FeedbackMessage>{error}</FeedbackMessage>}<button className="primary full" disabled={busy}>Create & share offer <Icon name="tag" size={17} /></button></form></Modal>;
}
