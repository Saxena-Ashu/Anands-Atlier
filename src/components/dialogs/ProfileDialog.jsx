import { useWorkspace } from '../../context/WorkspaceContext';
import { Icon, Modal } from '../ui';
import '../../lib/format';
export default function ProfileDialog() {
  const {
    user,
    data,
    perform,
    setModal,
    setUser,
    setData,
    setStore
  } = useWorkspace();
  return <Modal title={user.name} onClose={() => setModal(null)}><p>{user.role} · {user.store === 'all' ? 'All stores' : data.stores.find(s => s.id === user.store)?.name}</p><button className="secondary full" onClick={() => perform('logout', {}, () => {
      setUser(null);
      setData(null);
      setModal(null);
      setStore('all');
    })}><Icon name="logout" size={18} />Sign out / switch team member</button></Modal>;
}
