import test from 'node:test';
import assert from 'node:assert/strict';
import {salaryCalculation,ledgerStatement,ledgerAllocations,salaryLedgerPosition} from '../shared/payroll.mjs';
import {salarySettings,payrollPreview,postSalary} from '../server/payroll.mjs';
import {addStaffLedgerEntry} from '../server/staff-ledger.mjs';
import {staffLedgerRows,cashbookRows} from '../shared/staff-ledger.mjs';
const owner={id:'owner',role:'Owner'},employee={id:'staff',name:'Staff',role:'Tailor',store:'s1',salaryHistory:[{id:'rate',effectiveFrom:'2026-11-01',monthlySalary:30000,basis:'attendance'}]};
const records=(start=1,end=30,status='Present')=>Array.from({length:end-start+1},(_,index)=>({employee:'staff',store:'s1',date:'2026-11-'+String(start+index).padStart(2,'0'),status}));

test('Karigars use work fees only and cannot configure, calculate or post monthly salaries',()=>{
 const karigar={...employee,role:'Karigar'},db={employees:[karigar],attendance:records(),employeeLedger:[]};
 assert.deepEqual(salarySettings(karigar,{},db,owner),{monthlySalary:0,salaryBasis:'work'});
 assert.throws(()=>salarySettings(karigar,{monthlySalary:30000},db,owner),/paid per work/);
 assert.throws(()=>payrollPreview(db,'staff','2026-11',owner),e=>e.status===409);
 assert.throws(()=>postSalary(db,{employee:'staff',period:'2026-11',requestId:'karigar-salary-test-1234'},owner),e=>e.status===409);
 assert.equal(db.employeeLedger.length,0);
});
test('Attendance salary includes paid leave, weekly off, holiday, half days and explicit zero-paid days',()=>{
 const attendance=records();['Absent','Unpaid leave','Half day','Paid leave','Weekly off','Holiday'].forEach((status,index)=>attendance[index].status=status);
 const result=salaryCalculation(employee,attendance,'2026-11','2026-12-09');assert.equal(result.daysInMonth,30);assert.equal(result.payableUnits,27.5);assert.equal(result.amount,27500);assert.equal(result.canPost,true);assert.equal(result.counts.unmarked,0);assert.equal(result.counts.weeklyOff,1);
 const missing=salaryCalculation(employee,attendance.slice(1),'2026-11','2026-12-09');assert.equal(missing.unmarked,1);assert.equal(missing.canPost,false);
 assert.equal(salaryCalculation(employee,attendance,'2026-11','2026-11-15').closed,false);
});
test('Joining and mid-month rate changes are prorated by actual calendar days with exact paise totals',()=>{
 const worker={...employee,salaryHistory:[{id:'old',effectiveFrom:'2026-11-10',monthlySalary:10000,basis:'attendance'},{id:'new',effectiveFrom:'2026-11-20',monthlySalary:20000,basis:'attendance'}]};
 const result=salaryCalculation(worker,records(10,30),'2026-11','2026-12-09');assert.equal(result.eligibleDays,21);assert.equal(result.amount,10666.67);assert.equal(result.segments.length,2);assert.equal(result.days.reduce((n,d)=>n+Math.round(d.earned*100),0),1066667);assert.equal(result.segments.reduce((n,s)=>n+Math.round(s.amount*100),0),1066667);
 assert.throws(()=>salaryCalculation(worker,[],'2026-13'),e=>e.status===400);
});
test('Posting locks the original calculation and refuses incomplete, stale or duplicate salary accruals',()=>{
 const data={employees:[structuredClone(employee)],attendance:records(),employeeLedger:[]};
 assert.throws(()=>payrollPreview(data,'staff','2026-11',{id:'other',role:'Cashier'}),e=>e.status===403);
 const preview=payrollPreview(data,'staff','2026-11',owner),body={employee:'staff',period:'2026-11',requestId:'salary-post-test-123456',fingerprint:preview.fingerprint};
 assert.throws(()=>postSalary(data,body,{role:'Tailor'}),e=>e.status===403);
 data.attendance.pop();assert.throws(()=>postSalary(data,body,owner),e=>e.status===409);assert.equal(data.employeeLedger.length,0);data.attendance=records();data.attendance[0].status='Half day';
 assert.throws(()=>postSalary(data,body,owner),/changed/);const fresh=payrollPreview(data,'staff','2026-11',owner);const posted=postSalary(data,{...body,fingerprint:fresh.fingerprint},owner);assert.equal(posted.entry.amount,29500);assert.equal(postSalary(data,body,owner).duplicate,true);assert.equal(data.employeeLedger.length,1);
 const saved=structuredClone(posted.entry.calculation);data.attendance[0].status='Absent';assert.equal(payrollPreview(data,'staff','2026-11',owner).changedSincePosting,true);assert.deepEqual(posted.entry.calculation,saved);
 assert.throws(()=>salarySettings(data.employees[0],{monthlySalary:35000,salaryEffectiveFrom:'2026-11-01'},data,owner),e=>e.status===409);assert.equal(salarySettings(data.employees[0],{monthlySalary:35000,salaryEffectiveFrom:'2026-12-01'},data,owner).monthlySalary,35000);
});
test('Ledger shows dated salary receipts, advance allocation, outstanding vouchers and period opening balance',()=>{
 const due={id:'nov-salary',employee:'staff',store:'s1',type:'due',kind:'salary',amount:1000,date:'2026-11-30',at:'2026-11-30T12:00:00Z',note:'November salary'};
 const data={employees:[employee],orders:[],employeeLedger:[due,{id:'advance',employee:'staff',store:'s1',type:'payment',amount:200,date:'2026-11-10',at:'2026-11-10T12:00:00Z',method:'Cash'}]};
 const body={employee:'staff',type:'payment',against:due.id,amount:300,method:'Current Account',date:'2026-12-01',note:'November part salary',requestId:'salary-pay-test-123456'};addStaffLedgerEntry(data,body,owner);assert.equal(addStaffLedgerEntry(data,body,owner).duplicate,true);
 const rows=staffLedgerRows(data),account=ledgerAllocations(rows),entry=account.dues.find(d=>d.id===due.id);assert.equal(entry.paid,500);assert.equal(entry.remaining,500);assert.equal(entry.receipts.length,2);assert.equal(entry.receipts[1].date,'2026-12-01');
 const statement=ledgerStatement(rows,'2026-12-01','2026-12-09');assert.equal(statement.opening,800);assert.equal(statement.debit,300);assert.equal(statement.credit,0);assert.equal(statement.closing,500);
 assert.throws(()=>addStaffLedgerEntry(data,{...body,amount:501,requestId:'salary-overpay-test-1234'},owner),e=>e.status===409);
 const position=salaryLedgerPosition(rows,{employee:'staff',period:'2026-11',end:'2026-11-30',amount:1000},due.id);assert.equal(position.paid,500);assert.equal(position.remaining,500);assert.equal(position.receipts[1].date,'2026-12-01');
 assert.equal(cashbookRows(data).filter(r=>r.direction==='out').reduce((n,r)=>n+r.amount,0),500);
});
