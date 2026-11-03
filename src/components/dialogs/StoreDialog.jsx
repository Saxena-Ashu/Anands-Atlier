import { useWorkspace } from '../../context/WorkspaceContext';
import { Field, Modal } from '../ui';
export default function StoreDialog(){
  const {data,selected,perform,notify,setModal,busy,error}=useWorkspace();
  const store=data.stores.find(s=>s.id===selected);
  return <Modal title={store?'A little attention to your store.':'A new home for your craft.'} onClose={()=>setModal(null)}>
    <form onSubmit={e=>{e.preventDefault();perform('stores',Object.fromEntries(new FormData(e.currentTarget)),()=>{setModal(null);notify(store?'Store updated live':'Store added')})}}>
      {store&&<input type="hidden" name="id" value={store.id}/>}
      <Field label="Store name" name="name" defaultValue={store?.name} required/>
      <Field label="Store address" name="address" defaultValue={store?.address} required/>
      {error&&<p className="error">{error}</p>}
      <button className="primary full" disabled={busy}>{store?'Save store details':'Create store'}</button>
    </form>
  </Modal>
}
