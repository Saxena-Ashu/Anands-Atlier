import {FeedbackMessage} from '../components/common/Feedback';
import Select from '../components/common/Select';
import { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Field } from '../components/ui';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const statuses = ['Present', 'Half day', 'Absent', 'Paid leave', 'Unpaid leave', 'Weekly off', 'Holiday'];
const styles = `
.attendance-controls{display:flex;gap:18px;flex-wrap:wrap;padding:0 21px}
.attendance-controls .field{min-width:180px}
.attendance-select,.attendance-input{max-width:180px;padding:8px;border:1px solid #dedac8;border-radius:5px;background:white}
.attendance-footer{padding:18px 21px}
.attendance-month{margin-top:24px}
.attendance-hint{padding:0 21px 14px}
`;

export default function AttendancePage() {
  const { data, store, perform, busy, notify, error, isOwner,openModule } = useWorkspace();
  const [selectedStore, setStore] = useState(store === 'all' ? data.stores[0]?.id : store);
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [draft, setDraft] = useState({});
  const [editing, setEditing] = useState({});
  const employees = data.employees.filter(employee => employee.store === selectedStore && employee.role !== 'Owner');
  const records = (data.attendance || []).filter(record => record.store === selectedStore);
  const daily = records.filter(record => record.date === day);
  const monthly = records.filter(record => record.date.startsWith(month + '-'));
  function save(event) {
    event.preventDefault();
    const entries = draft;
    perform('attendance', { store: selectedStore, date: day, entries }, () => {
      setDraft({});
      setEditing({});
      notify('Daily attendance saved');
    });
  }
  return <><style>{styles}</style>
    <section className="panel">
      <div className="section-heading"><div><h2>Daily attendance</h2><p>Mark attendance by store and date. Owners can edit today’s saved attendance.</p></div></div>
      <form onSubmit={save}>
        <div className="attendance-controls">
          <Field label="Store"><Select value={selectedStore || ''} onChange={event => { setStore(event.target.value); setDraft({}); setEditing({}); }}>
            {data.stores.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select></Field>
          <Field label="Attendance date" type="date" value={day} max={today()} required onChange={event => { setDay(event.target.value); setDraft({}); setEditing({}); }} />
        </div>
        <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Role</th><th>Attendance</th>{isOwner&&day===today()&&<th>Actions</th>}</tr></thead><tbody>
          {employees.map(employee => <tr key={employee.id}><td>{employee.name}</td><td>{employee.role}</td><td>
            <Select disabled={isOwner&&day===today()&&daily.some(record=>record.employee===employee.id)&&!editing[employee.id]} className="attendance-select" aria-label={employee.name + ' attendance'} value={draft[employee.id] ?? daily.find(record => record.employee === employee.id)?.status ?? ''} onChange={event => setDraft({ ...draft, [employee.id]: event.target.value })}>
              <option value="">Unmarked</option>{statuses.map(status => <option key={status}>{status}</option>)}
            </Select>
          </td>{isOwner&&day===today()&&<td>{daily.some(record=>record.employee===employee.id)&&<button type="button" className="text-button" onClick={()=>setEditing({...editing,[employee.id]:true})}>{editing[employee.id]?'Editing':'Edit attendance'}</button>}</td>}</tr>)}
        </tbody></table></div>
        <div className="attendance-footer">
          {error && <FeedbackMessage>{error}</FeedbackMessage>}
          {!employees.length && <p>No employees are assigned to this store.</p>}
          <button className="primary" disabled={busy || !Object.keys(draft).length}>{Object.keys(editing).length?'Save attendance changes':'Save attendance'}</button>
        </div>
      </form>
    </section>
    <section className="panel attendance-month">
      <div className="section-heading"><div><h2>Monthly attendance summary</h2><p>Salary settings, calculations and payment history are maintained in the employee ledger.</p></div><button className="secondary" onClick={()=>openModule('Employee & karigar ledgers')}>Open ledgers</button></div>
      <div className="attendance-controls"><Field label="Month" type="month" value={month} onChange={event=>setMonth(event.target.value)}/></div>
      <div className="table-wrap"><table><thead><tr><th>Employee</th>{statuses.map(status=><th key={status}>{status}</th>)}<th>Paid day units</th></tr></thead><tbody>{employees.map(employee=>{const entries=monthly.filter(r=>r.employee===employee.id),counts=statuses.map(status=>entries.filter(r=>r.status===status).length),paid=entries.reduce((n,r)=>n+(['Present','Paid leave','Weekly off','Holiday'].includes(r.status)?1:r.status==='Half day'?.5:0),0);return <tr key={employee.id}><td>{employee.name}</td>{counts.map((count,index)=><td key={statuses[index]}>{count}</td>)}<td>{paid}</td></tr>})}</tbody></table></div>
    </section>
  </>;
}

