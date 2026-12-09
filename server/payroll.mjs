import crypto from 'node:crypto';
import {salaryCalculation,validPayrollDate} from '../shared/payroll.mjs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export function salarySettings(employee,body,db,user){
 if(employee.role==='Karigar'){
  if(body.monthlySalary!==undefined&&Number(body.monthlySalary)!==0)fail('Karigars are paid per work, not by monthly salary');
  return {monthlySalary:0,salaryBasis:'work'};
 }
 if(body.monthlySalary===undefined)return {};
 if(['Owner','Developer'].includes(employee.role))fail('Salary setup is available for employees');
 const amount=Number(body.monthlySalary),date=String(body.salaryEffectiveFrom||'');
 if(body.monthlySalary===''||!Number.isFinite(amount)||amount<0||amount>999999999.99||Math.abs(amount*100-Math.round(amount*100))>1e-5)fail('Enter a valid monthly salary with up to two decimal places');
 if(!validPayrollDate(date)||date<'2000-01-01'||date>'2100-12-31')fail('Choose a valid salary effective date');
 const history=employee.salaryHistory||[],same=history.find(p=>p.effectiveFrom===date&&p.monthlySalary===amount&&p.basis==='attendance');
 if(same)return {};
 if(body.salaryRevision!==undefined&&Number(body.salaryRevision)!==(employee.salaryRevision||0))fail('Salary settings changed. Reopen employee details.',409);
 const locked=(db.employeeLedger||[]).filter(r=>r.employee===employee.id&&r.kind==='salary').map(r=>r.calculation.end).sort().at(-1);
 if(locked&&date<=locked)fail('Salary has already been posted through '+locked+'. Use a later effective date; posted vouchers cannot be rewritten.',409);
 const at=new Date().toISOString(),plan={id:crypto.randomUUID(),effectiveFrom:date,monthlySalary:amount,basis:'attendance',at,by:user.id};
 return {monthlySalary:amount,salaryBasis:'attendance',salaryEffectiveFrom:date,salaryRevision:(employee.salaryRevision||0)+1,salaryHistory:[...history.filter(p=>p.effectiveFrom!==date),plan].sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom))};
}
export function payrollPreview(db,employeeId,period,user){
 const employee=db.employees.find(e=>e.id===employeeId&&!['Owner','Developer'].includes(e.role));if(!employee)fail('Employee not found',404);
 if(user.role!=='Owner'&&employee.id!==user.id)fail('Only the owner or the employee can view this salary calculation',403);
 if(employee.role==='Karigar')fail('Karigars are paid per work. Use Karigar order payments and Ledgers.',409);
 const calculation=salaryCalculation(employee,db.attendance||[],period),fingerprint=crypto.createHash('sha256').update(JSON.stringify(calculation)).digest('hex');
 const posted=(db.employeeLedger||[]).find(r=>r.employee===employee.id&&r.kind==='salary'&&r.period===period);
 return {calculation,fingerprint,posted,changedSincePosting:Boolean(posted)&&JSON.stringify(posted.calculation)!==JSON.stringify(calculation)};
}
export function postSalary(db,body,user){
 if(user.role!=='Owner')fail('Only the owner can post salaries',403);
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId||''))fail('Reopen the salary calculation');
 const preview=payrollPreview(db,body.employee,body.period,user);if(preview.posted)return {entry:preview.posted,duplicate:true};
 const c=preview.calculation;if(!c.closed)fail('Post salary after the calendar month has ended. Payments before then can be recorded as advances.',409);
 if(!c.eligibleDays)fail('No monthly salary is configured for this period',409);
 if(c.unmarked)fail('Complete the '+c.unmarked+' unmarked attendance days before posting salary',409);
 if(body.fingerprint!==preview.fingerprint)fail('Attendance or salary settings changed. Calculate the salary again.',409);
 const employee=db.employees.find(e=>e.id===body.employee),id=crypto.randomUUID();
 const entry={id,employee:employee.id,store:employee.store,type:'due',kind:'salary',period:c.period,amount:c.amount,date:c.end,at:c.end+'T23:59:00+05:30',createdAt:new Date().toISOString(),by:user.id,requestId:body.requestId,voucherNo:'SAL-'+c.period.replace('-','')+'-'+id.slice(0,8).toUpperCase(),note:'Attendance salary · '+c.period,calculation:c};
 db.employeeLedger??=[];db.employeeLedger.push(entry);return {entry,duplicate:false};
}
