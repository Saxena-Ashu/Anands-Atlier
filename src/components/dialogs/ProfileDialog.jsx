import {FeedbackMessage} from '../Feedback';
import PhoneField from '../PhoneField';
import {UserIdForm} from '../AccountControls';
import PasswordForm from '../PasswordForm';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Icon, Modal, Field } from '../ui';
import '../../lib/format';
export default function ProfileDialog() {
  const {
    user,
    data,
    perform,
    setModal,
    setUser,
    setData,
    setStore, busy, error, notify
  } = useWorkspace();
  return <Modal title={user.name} onClose={() => setModal(null)}><p>{user.role} · {user.store === 'all' ? 'All stores' : data.stores.find(s => s.id === user.store)?.name}</p><h4 style={{margin:'24px 0 14px'}}>Change user ID</h4><UserIdForm user={user} onChanged={setUser}/><h4 style={{margin:'24px 0 14px'}}>WhatsApp recovery number</h4><p className="modal-intro">{user.phone||'No recovery number set yet'}</p><form onSubmit={e=>{e.preventDefault();perform('profile/phone',Object.fromEntries(new FormData(e.currentTarget)),updated=>{setUser(updated);notify('Recovery number saved')})}}><PhoneField label="Registered WhatsApp number" defaultValue={user.phone||''} required/><Field label="Current password to confirm" type="password" name="currentPassword" autoComplete="current-password" required/><button className="secondary full" disabled={busy}>Save recovery number</button></form><h4 style={{margin:'26px 0 14px'}}>Change password</h4><PasswordForm onChanged={setUser}/>{error&&<FeedbackMessage>{error}</FeedbackMessage>}<button style={{marginTop:24}} className="secondary full" onClick={() => perform('logout', {}, () => {
      setUser(null);
      setData(null);
      setModal(null);
      setStore('all');
    })}><Icon name="logout" size={18} />Sign out / switch team member</button></Modal>;
}
