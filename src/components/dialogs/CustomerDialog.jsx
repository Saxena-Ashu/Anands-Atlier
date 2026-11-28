import OrderMeasurements from '../measurements/OrderMeasurements';
import {customerDirectory} from '../../lib/customer-directory';
import PhoneField from '../common/PhoneField';
import {FeedbackMessage} from '../common/Feedback';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Field, Modal } from '../ui';

export default function CustomerDialog() {
  const { user, data, current, setModal, table, perform, notify, busy, error } = useWorkspace();
  const phone = current.phone?.replace(/\D/g, '');
  const history = data.orders.filter(order => order.store === current.store && order.customer?.trim().toLocaleLowerCase()===current.customer?.trim().toLocaleLowerCase() &&
    (phone ? order.phone?.replace(/\D/g, '') === phone : order.id === current.id));

  const saved=customerDirectory(history,current.store)[0]?.measurementProfiles||[];
  return <Modal title={current.customer} wide onClose={() => setModal(null)}>
    {current.invoice&&user.role!=='Owner'&&<p className="modal-intro">This customer record belongs to a billed quotation. Only the owner can revise it.</p>}
    {!['Tailor','Karigar'].includes(user.role)&&(!current.invoice||user.role==='Owner') && <form onSubmit={event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.currentTarget));
      perform('customer/edit', { id: current.id, ...values }, () => notify('Customer details updated'));
    }}>
      <div className="form-grid">
        <Field label="Customer name" name="customer" defaultValue={current.customer} required />
        <PhoneField label="Customer WhatsApp number" defaultValue={current.phone} required/>
      </div>
      <Field label="Billing address" name="customerAddress" defaultValue={current.customerAddress} />
      {error && <FeedbackMessage>{error}</FeedbackMessage>}
      <button className="primary" disabled={busy}>Save customer details</button>
    </form>}
    <p className="modal-intro">Order history and saved measurements for this customer.</p>
    {table(history, true)}
    <section style={{marginTop:24}}><h3>Saved outfit measurements</h3>{saved.length?<OrderMeasurements order={{outfitItems:saved.map(profile=>({...profile,quantity:1}))}}/>:<p className="modal-intro">No measurements saved yet. Add them in the quotation’s Measurements & dates tab.</p>}</section>
  </Modal>;
}
