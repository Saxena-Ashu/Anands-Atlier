import {useState} from 'react';
import SalaryFields from '../auth/SalaryFields';
import {FeedbackMessage} from '../common/Feedback';
import PhoneField from '../common/PhoneField';
import Select from '../common/Select';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Field, Modal } from '../ui';
export default function TeamMemberDialog() {
  const {
    data,
    error,
    busy,
    perform,
    notify,
    setModal
  } = useWorkspace();
  const [role,setRole]=useState('Sales Staff');
  return <Modal title="Welcome a new craftsperson." onClose={() => setModal(null)}><form onSubmit={e => {
      e.preventDefault();
      perform('employees', Object.fromEntries(new FormData(e.currentTarget)), () => {
        setModal(null);
        notify('Team member added with role-based access');
      });
    }}><Field label="User ID" name="username" pattern="[a-zA-Z0-9._\-]{3,50}" required/><Field label="Full name" name="name" required /><PhoneField label="Registered WhatsApp number" required/><Field label="Store"><Select name="store">{data.stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field><Field label="Access role"><Select name="role" value={role} onChange={e=>setRole(e.target.value)}>{['Sales Staff', 'Cashier', 'Tailor', 'Karigar'].map(r => <option key={r}>{r}</option>)}</Select></Field>{role==='Karigar'?<p className="modal-intro">Karigars are paid per work. Set work fees on their assigned orders and record advances in Ledgers.</p>:<SalaryFields/>}<Field label="Initial password (at least 8 characters)" type="password" name="pin" minLength={8} maxLength={128} required />{error && <FeedbackMessage>{error}</FeedbackMessage>}<button className="primary full" disabled={busy}>Create team member</button></form></Modal>;
}
