import { useWorkspace } from '../../context/WorkspaceContext';
import { Icon, Field, Modal } from '../ui';
import '../../lib/format';
export default function QuotationDialog({quotation}) {
  const {
    data,
    store,
    error,
    busy,
    perform,
    notify,
    setModal,
    setSelected
  } = useWorkspace();
  return <Modal title={quotation?"Edit quotation":"A new creation begins."} wide onClose={() => setModal(null)}><p className="modal-intro">Capture the details. Your store manager will review the quotation.</p><form onSubmit={e => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.currentTarget));
      body.customerAddress=quotation?.customerAddress;
      body.measurements = Object.fromEntries(['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length'].map(k => [k, body[k]]));
      perform(quotation?'quotation/edit':'orders', {...body,id:quotation?.id}, o => {
        setSelected(o.id);
        setModal('order');
        notify(quotation?'Quotation updated':'Quotation submitted for manager approval');
      });
    }}><div className="form-grid"><Field label="Customer name" name="customer" defaultValue={quotation?.customer} placeholder="Full name" required /><Field label="WhatsApp number (with country code)" name="phone" defaultValue={quotation?.phone} placeholder="+91 98765 43210" required /><Field label="Store"><select name="store" disabled={!!quotation} defaultValue={quotation?.store ?? (store === 'all' ? data.stores[0]?.id : store)}>{data.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field label="Garment / outfit" name="garment" defaultValue={quotation?.garment} placeholder="e.g. Silk bridal blouse" required /><Field label="Expected delivery" type="date" name="due" defaultValue={quotation?.due} required /><Field label="Fabric & cloth details" name="fabric" defaultValue={quotation?.fabric} placeholder="Material, colour, metres, supplied by…" required /></div><div className="form-section-title"><Icon name="scissors" size={18} />Measurements <span>in inches</span></div><div className="measure-grid">{['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length'].map(n => <Field key={n} label={n} name={n} defaultValue={quotation?.measurements?.[n]} type="number" min="0" max="200" step="0.25" placeholder="0.00" />)}</div><Field label="Fitting preferences & special instructions"><textarea name="notes" defaultValue={quotation?.notes} placeholder="Neckline, fit, lining, embroidery, trial notes…" rows="3" /></Field><div className="form-grid"><Field label="Estimated amount (₹)" type="number" min="1" name="amount" step="0.01" defaultValue={quotation?.amount} required /><Field label="Advance received (₹)" type="number" name="paid" step="0.01" min="0" defaultValue={quotation?.paid??0} required /></div>{error && <p className="error">{error}</p>}<footer className="modal-footer"><button type="button" className="secondary" onClick={() => setModal(null)}>Cancel</button><button className="primary" disabled={busy}>{quotation?'Save quotation':'Submit quotation'} <Icon name="arrow" size={16} /></button></footer></form></Modal>;
}
