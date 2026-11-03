import { useWorkspace } from '../context/WorkspaceContext';
import { Icon } from '../components/ui';
import '../lib/format';

// Styles stay with the page that owns them.
const pageStyles = `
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
    setError
  } = useWorkspace();
  return <><style>{pageStyles}</style><section className="panel"><div className="section-heading"><div><h2>Great craft starts with great people.</h2><p>Owners oversee. Managers approve. Employees measure. Tailors create.</p></div>{isOwner && <button className="primary" onClick={() => {
          setError('');
          setModal('employee');
        }}><Icon name="plus" size={16} />Add member</button>}</div><div className="table-wrap"><table><thead><tr><th>TEAM MEMBER</th><th>STORE</th><th>ROLE</th><th>ACCESS</th></tr></thead><tbody>{data.employees.filter(e => store === 'all' || e.store === store || e.role === 'Owner').map(e => <tr key={e.id}><td><div className="customer-cell"><span className="avatar">{e.name[0]}</span><strong>{e.name}</strong></div></td><td>{e.store === 'all' ? 'All stores' : data.stores.find(s => s.id === e.store)?.name}</td><td><span className="role-pill">{e.role}</span></td><td className="muted">{{
                  Owner: 'Full workspace access',
                  Manager: 'Store, billing, assignments & campaigns',
                  Employee: 'Customer measurements & quotations',
                  Tailor: 'Assigned garments & progress'
                }[e.role]}</td></tr>)}</tbody></table></div></section></>;
}
