import { useWorkspace } from '../../context/WorkspaceContext';
import { Modal } from '../ui';
import InvoiceDocument from '../billing/InvoiceDocument';
export default function InvoiceDialog(){const {current,setModal}=useWorkspace();return <Modal title="Final invoice" wide onClose={()=>setModal(null)}><style>{`.modal:has(.invoice-sheet){width:960px}.modal:has(.invoice-sheet)>header{margin-bottom:18px}@media print{.modal:has(.invoice-sheet)>header{display:none!important}}`}</style><InvoiceDocument invoice={current.invoice}/></Modal>}
