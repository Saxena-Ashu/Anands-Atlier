import { useWorkspace } from '../../context/WorkspaceContext';
import { Icon, Modal } from '../ui';
import '../../lib/format';
export default function TrackingDialog() {
  const {
    setModal,
    trackForm
  } = useWorkspace();
  return <Modal title="A garment’s journey." onClose={() => setModal(null)}><p className="modal-intro">Customers can use their unique number without signing in.</p>{trackForm}<a className="text-button" href="?track=1" target="_blank" rel="noreferrer">Open customer tracking page <Icon name="arrow" size={16} /></a></Modal>;
}
