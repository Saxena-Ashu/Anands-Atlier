import {FeedbackMessage} from '../common/Feedback';
import Select from '../common/Select';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Field, Modal } from '../ui';
export default function StoreDialog({storeId,onClose,onSaved}={}){
  const {data,selected,perform,notify,setModal,busy,error}=useWorkspace();
  const store=data.stores.find(s=>s.id===(storeId||selected));
  const close=()=>{if(onClose)onClose();else setModal(null)};
  return <Modal title={store?'A little attention to your store.':'A new home for your craft.'} onClose={close}>
    <form onSubmit={e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));perform('stores',values,()=>{if(onSaved)onSaved({...store,...values});else close();notify(store?'Store updated live':'Store added')})}}>
      {store&&<input type="hidden" name="id" value={store.id}/>}
      <Field label="Store name" name="name" defaultValue={store?.name} required/>
      <Field label="Store address" name="address" defaultValue={store?.address} required/>
      <h4>Invoice & GST details</h4><Field label="GST registration type"><Select name="gstTreatment" defaultValue={store?.gstTreatment||(store?.gstin?'regular':'unregistered')}><option value="unregistered">Not GST registered · regular invoice</option><option value="regular">Regular GST registered · tax invoice</option><option value="composition">Composition scheme · bill of supply</option></Select></Field><Field label="IRP e-invoicing requirement"><Select name="eInvoiceRequired" defaultValue={store?.eInvoiceRequired?'yes':'no'}><option value="no">Not applicable (confirm with accountant)</option><option value="yes">Applicable · block issue until IRP is integrated</option></Select></Field><Field label="HSN / SAC code (confirm classification with accountant)" name="sac" pattern="[0-9]{4,8}" defaultValue={store?.sac||''}/><div className="form-grid">{[['Store phone','phone'],['GSTIN (if registered)','gstin'],['State','state']].map(([label,name])=><Field key={name} label={label} name={name} defaultValue={store?.[name]||''}/>)}<Field label="GST state code (2 digits, not postal PIN)" name="stateCode" pattern="[0-9]{2}" maxLength={2} inputMode="numeric" title="Enter the two-digit GST state code, e.g. 09 for Uttar Pradesh. Do not enter a postal PIN." placeholder="e.g. 09" defaultValue={store?.stateCode||''}/><Field label="GST rate included in price (%)" name="gstRate" type="number" min="0" max="100" step="0.01" defaultValue={store?.gstRate||0}/></div>
      <h4>Customer payment details</h4><p className="modal-intro">These details appear on new invoices. A payment QR is generated from your UPI ID.</p><div className="form-grid">{[['UPI ID','upiId'],['Account holder name','accountName'],['Bank account number','accountNumber'],['Bank name','bankName'],['IFSC code','ifsc'],['Branch','branch']].map(([label,name])=><Field key={name} label={label} name={name} defaultValue={store?.[name]||''}/>)}</div>
      {error&&<FeedbackMessage>{error}</FeedbackMessage>}
      <button className="primary full" disabled={busy}>{store?'Save store details':'Create store'}</button>
    </form>
  </Modal>
}
