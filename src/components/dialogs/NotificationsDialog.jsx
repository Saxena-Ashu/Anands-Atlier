import { useWorkspace } from '../../context/WorkspaceContext';
import { Icon, Modal } from '../ui';
import '../../lib/format';
export default function NotificationsDialog() {
  const {
    data,
    setModal
  } = useWorkspace();
  return <Modal title="From around your atelier." onClose={() => setModal(null)}>{data.activity.slice(0, 10).map((a, i) => <div className="notice-row" key={i}><Icon name="bell" size={18} /><div><p>{a.text}</p><small>{new Date(a.at).toLocaleString('en-IN')}</small></div></div>)}</Modal>;
}
