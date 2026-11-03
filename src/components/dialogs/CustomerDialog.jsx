import { useWorkspace } from '../../context/WorkspaceContext';
import { Field, Modal } from '../ui';

export default function CustomerDialog() {
  const { user, data, current, setModal, table, perform, notify, busy, error } = useWorkspace();
  const phone = current.phone?.replace(/\D/g, '');
  const history = data.orders.filter(order => order.store === current.store &&
    (phone ? order.phone?.replace(/\D/g, '') === phone : order.id === current.id));

  return <Modal title={current.customer} wide onClose={() => setModal(null)}>
    {user.role !== 'Tailor' && <form onSubmit={event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.currentTarget));
      perform('customer/edit', { id: current.id, ...values }, () => notify('Customer details updated'));
    }}>
      <div className="form-grid">
        <Field label="Customer name" name="customer" defaultValue={current.customer} required />
        <Field label="WhatsApp number with country code" name="phone" defaultValue={current.phone} required />
      </div>
      <Field label="Billing address" name="customerAddress" defaultValue={current.customerAddress} />
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>Save customer details</button>
    </form>}
    <p className="modal-intro">Order history and saved measurements for this customer.</p>
    {table(history, true)}
  </Modal>;
}
