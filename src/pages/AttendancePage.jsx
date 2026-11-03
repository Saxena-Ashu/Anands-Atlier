import { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Field } from '../components/ui';
import { money } from '../lib/format';

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const statuses = ['Present', 'Half day', 'Absent', 'Paid leave', 'Unpaid leave'];
const styles = `
.attendance-controls{display:flex;gap:18px;flex-wrap:wrap;padding:0 21px}
.attendance-controls .field{min-width:180px}
.attendance-select,.attendance-input{max-width:180px;padding:8px;border:1px solid #dedac8;border-radius:5px;background:white}
.attendance-footer{padding:18px 21px}
.attendance-month{margin-top:24px}
.attendance-hint{padding:0 21px 14px}
`;

export default function AttendancePage() {
  const { data, store, perform, busy, notify, error } = useWorkspace();
  const [selectedStore, setStore] = useState(store === 'all' ? data.stores[0]?.id : store);
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [draft, setDraft] = useState({});
  const [workingDays, setWorkingDays] = useState('');
  const [salaries, setSalaries] = useState({});
  const employees = data.employees.filter(employee => employee.store === selectedStore && employee.role !== 'Owner');
  const records = (data.attendance || []).filter(record => record.store === selectedStore);
  const daily = records.filter(record => record.date === day);
  const monthly = records.filter(record => record.date.startsWith(month + '-'));
  function save(event) {
    event.preventDefault();
    const entries = draft;
    perform('attendance', { store: selectedStore, date: day, entries }, () => {
      setDraft({});
      notify('Daily attendance saved');
    });
  }
  return <><style>{styles}</style>
    <section className="panel">
      <div className="section-heading"><div><h2>Daily attendance</h2><p>Mark attendance by store and date.</p></div></div>
      <form onSubmit={save}>
        <div className="attendance-controls">
          <Field label="Store"><select value={selectedStore || ''} onChange={event => { setStore(event.target.value); setDraft({}); }}>
            {data.stores.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></Field>
          <Field label="Attendance date" type="date" value={day} max={today()} required onChange={event => { setDay(event.target.value); setDraft({}); }} />
        </div>
        <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Role</th><th>Attendance</th></tr></thead><tbody>
          {employees.map(employee => <tr key={employee.id}><td>{employee.name}</td><td>{employee.role}</td><td>
            <select className="attendance-select" aria-label={employee.name + ' attendance'} value={draft[employee.id] ?? daily.find(record => record.employee === employee.id)?.status ?? ''} onChange={event => setDraft({ ...draft, [employee.id]: event.target.value })}>
              <option value="">Unmarked</option>{statuses.map(status => <option key={status}>{status}</option>)}
            </select>
          </td></tr>)}
        </tbody></table></div>
        <div className="attendance-footer">
          {error && <p className="error" role="alert">{error}</p>}
          {!employees.length && <p>No employees are assigned to this store.</p>}
          <button className="primary" disabled={busy || !Object.keys(draft).length}>Save attendance</button>
        </div>
      </form>
    </section>
    <section className="panel attendance-month">
      <div className="section-heading"><div><h2>Monthly salary estimate</h2><p>Enter the scheduled working days and each employee’s full monthly salary.</p></div></div>
      <div className="attendance-controls">
        <Field label="Month" type="month" value={month} onChange={event => setMonth(event.target.value)} />
        <Field label="Scheduled working days" type="number" min="1" max="31" value={workingDays} onChange={event => setWorkingDays(event.target.value)} />
      </div>
      <p className="attendance-hint">Present and paid leave count as one paid day. Half days count as 0.5. Estimates use recorded paid days only, before deductions or overtime.</p>
      <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Present</th><th>Half days</th><th>Absent</th><th>Paid leave</th><th>Unpaid leave</th><th>Unmarked working days</th><th>Paid days</th><th>Monthly salary (₹)</th><th>Estimated pay</th></tr></thead><tbody>
        {employees.map(employee => {
          const entries = monthly.filter(record => record.employee === employee.id);
          const counts = statuses.map(status => entries.filter(record => record.status === status).length);
          const paid = counts[0] + counts[1] / 2 + counts[3];
          const salary = salaries[employee.id] ?? '';
          const validDays = Number.isInteger(Number(workingDays)) && Number(workingDays) >= Math.max(1, entries.length) && Number(workingDays) <= 31;
          return <tr key={employee.id}><td>{employee.name}</td>{counts.map((count, i) => <td key={statuses[i]}>{count}</td>)}
            <td>{validDays ? Number(workingDays) - entries.length : '—'}</td><td>{paid}</td>
            <td><input className="attendance-input" aria-label={employee.name + ' monthly salary'} type="number" min="0" step="0.01" value={salary} onChange={event => setSalaries({ ...salaries, [employee.id]: event.target.value })} /></td>
            <td>{validDays && salary !== '' && Number(salary) >= 0 ? money(Math.round(Number(salary) * paid / Number(workingDays) * 100) / 100) : '—'}</td>
          </tr>;
        })}
      </tbody></table></div>
    </section>
  </>;
}

