import {FeedbackMessage} from '../components/Feedback';
import {useState} from 'react';
import EditMemberDialog, {DeleteMemberDialog} from '../components/dialogs/EditMemberDialog';
import { useWorkspace } from '../context/WorkspaceContext';
import { Icon } from '../components/ui';
import '../lib/format';

// Styles stay with the page that owns them.
const pageStyles = `
.team-actions{display:flex;gap:10px;align-items:center}.team-actions button{width:36px;height:36px;display:grid;place-items:center;border:1px solid #dcd5bc;background:#f8f5ea;border-radius:8px;transition:background .15s}.team-actions button:hover{background:#eee8d5}html body .team-actions .delete-member{background:#fff2ee;border-color:#edc4bc;color:#b43d35!important}.team-actions .delete-member svg{color:#b43d35!important}.team-actions button:disabled{opacity:.35}.team-phone{display:block;font-size:12px;margin-top:5px}

.role-pill {
  background:#eeedde;
  color:#8c8554;
  border-radius:5px;
  padding:5px 9px;
  font-size:12px}
`;
export default function TeamPage() {
  const {
    data,
    store,
    isOwner,
    setModal,
    setError, error, busy
  } = useWorkspace();
  const [editing,setEditing]=useState(null),[deleting,setDeleting]=useState(null);
  return <><style>{pageStyles}</style><section className="panel"><div className="section-heading"><div><h2>Great craft starts with great people.</h2><p>Owners oversee. Cashiers bill. Sales staff measure and quote. Tailors and karigars create.</p></div>{isOwner && <button className="primary" onClick={() => {
          setError('');
          setModal('employee');
        }}><Icon name="plus" size={16} />Add member</button>}</div><div className="table-wrap"><table><thead><tr><th>TEAM MEMBER</th><th>STORE</th><th>ROLE</th><th>ACCESS</th>{isOwner&&<th>ACTIONS</th>}</tr></thead><tbody>{data.employees.filter(e => store === 'all' || e.store === store || e.role === 'Owner').map(e => <tr key={e.id}><td><div className="customer-cell"><span className="avatar">{e.name[0]}</span><div><strong>{e.name}</strong><small className="team-phone">{e.phone||'WhatsApp number not set'}</small></div></div></td><td>{e.store === 'all' ? 'All stores' : data.stores.find(s => s.id === e.store)?.name}</td><td><span className="role-pill">{e.role}</span></td><td className="muted">{{
                  Owner: 'Full workspace access',
                  Cashier: 'Store, billing, assignments & campaigns',
                  'Sales Staff': 'Customer measurements & quotations',
                  Tailor: 'Assigned garments & progress',
                  Karigar: 'Assigned garments & progress'
                }[e.role]}</td>{isOwner&&<td><div className="team-actions"><button aria-label={'Edit '+e.name} title="Edit user details & password" onClick={()=>{setError('');setEditing(e)}}><Icon name="edit" size={17}/></button><button className="delete-member" disabled={e.role==='Owner'||busy} aria-label={'Delete '+e.name} title={e.role==='Owner'?'Owner account is protected':'Delete user'} onClick={()=>{setError('');setDeleting(e)}}><Icon name="trash" size={17}/></button></div></td>}</tr>)}</tbody></table></div>{error&&<FeedbackMessage>{error}</FeedbackMessage>}</section>{editing&&<EditMemberDialog member={editing} onClose={()=>setEditing(null)}/>} {deleting&&<DeleteMemberDialog member={deleting} onClose={()=>setDeleting(null)}/>}</>;
}
