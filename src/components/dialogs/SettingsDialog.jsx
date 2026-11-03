import { useWorkspace } from '../../context/WorkspaceContext';
import { Modal } from '../ui';
import '../../lib/format';
export default function SettingsDialog() {
  const {
    data,
    setModal,
    setPage,
    isManager,
    connected
  } = useWorkspace();
  return <Modal title="Your atelier workspace." onClose={() => setModal(null)}><div className="settings-row"><strong>Data connection</strong><span className="live"><i />{connected ? 'Connected · live updates' : 'Reconnecting'}</span></div><p className="detail-text">Changes are saved to your local server and shared immediately with connected team members.</p><div className="settings-row"><strong>WhatsApp</strong><span className="role-pill">{data.integrations?.whatsapp?.some(s=>s.state==='connected')?'OpenWA connected':'OpenWA · QR pairing'}</span></div><p className="detail-text">Each store links its own WhatsApp number. Scan once in Stores to save the connection and enable automatic order notifications.</p>{isManager&&<button className="secondary" onClick={()=>{setModal(null);setPage('Stores')}}>Manage store WhatsApp connections</button>}<div className="settings-row"><strong>Demo environment</strong><span className="role-pill">Sample data</span></div><p className="detail-text">Sample users use PIN 1234. This local workspace needs production authentication, HTTPS, a hosted database and WhatsApp credentials before use with real customer data.</p></Modal>;
}
