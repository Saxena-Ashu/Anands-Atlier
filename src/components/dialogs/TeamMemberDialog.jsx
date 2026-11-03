import { useWorkspace } from '../../context/WorkspaceContext';
import { Field, Modal } from '../ui';
import '../../lib/format';
export default function TeamMemberDialog() {
  const {
    data,
    error,
    busy,
    perform,
    notify,
    setModal
  } = useWorkspace();
  return <Modal title="Welcome a new craftsperson." onClose={() => setModal(null)}><form onSubmit={e => {
      e.preventDefault();
      perform('employees', Object.fromEntries(new FormData(e.currentTarget)), () => {
        setModal(null);
        notify('Team member added with role-based access');
      });
    }}><Field label="Full name" name="name" required /><Field label="Store"><select name="store">{data.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field label="Access role"><select name="role">{['Employee', 'Manager', 'Tailor'].map(r => <option key={r}>{r}</option>)}</select></Field><Field label="Sign-in PIN (4–8 digits)" type="password" name="pin" pattern="[0-9]{4,8}" required />{error && <p className="error">{error}</p>}<button className="primary full" disabled={busy}>Create team member</button></form></Modal>;
}
