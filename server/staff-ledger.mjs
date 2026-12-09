import {ledgerAllocations} from '../shared/payroll.mjs';
import {staffLedgerRows} from '../shared/staff-ledger.mjs';
import crypto from 'node:crypto';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export function addStaffLedgerEntry(db,body,user){
 if(user.role!=='Owner')fail('Only the owner can record employee ledger entries',403);
 const employee=db.employees.find(e=>e.id===body.employee&&!e.deletedAt&&!['Owner','Developer'].includes(e.role));
 if(!employee)fail('Employee not found',404);
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId||''))fail('Reopen the ledger form');
 if(!['due','payment'].includes(body.type))fail('Choose an amount due or a payment');
 if(body.kind!==undefined&&body.kind!=='advance')fail('Choose a valid payment purpose');
 if(body.kind==='advance'&&(body.type!=='payment'||body.against))fail('Record advances on account without a due voucher');
 const value=Number(body.amount);if(body.amount==null||String(body.amount).trim()===''||!Number.isFinite(value)||value<=0||value>999999999.99||Math.abs(value*100-Math.round(value*100))>1e-5)fail('Enter a valid amount with up to two decimal places');
 if(body.type==='payment'&&!['Cash','CC','Current Account'].includes(body.method))fail('Choose Cash, CC or Current Account');
 const date=String(body.date||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date||date>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date()))fail('Choose a valid date not in the future');
 db.employeeLedger??=[];
 const previous=db.employeeLedger.find(r=>r.requestId===body.requestId);
 if(previous){if(previous.employee!==employee.id||previous.type!==body.type||previous.amount!==value||previous.method!==(body.type==='payment'?body.method:undefined)||previous.date!==date||previous.note!==String(body.note||'').trim().slice(0,500)||(previous.against||'')!==String(body.against||'')||previous.kind!==body.kind)fail('This payment reference was already used for different details',409);return {entry:previous,duplicate:true}}
 const against=String(body.against||'');
 if(body.type==='payment'&&against){const due=ledgerAllocations(staffLedgerRows(db).filter(r=>r.employee===employee.id)).dues.find(d=>d.id===against&&d.source!=='work');if(!due)fail('Choose a salary or other due voucher for this employee');if(value>due.remaining)fail('Payment exceeds this voucher’s remaining balance. Refresh the ledger.',409)}
 const id=crypto.randomUUID();
 const entry={id,voucherNo:(body.type==='payment'?'PAY':'JRN')+'-'+date.replaceAll('-','')+'-'+id.slice(0,8).toUpperCase(),against:body.type==='payment'?against:undefined,employee:employee.id,store:employee.store,type:body.type,amount:value,method:body.type==='payment'?body.method:undefined,date,at:date+'T12:00:00+05:30',createdAt:new Date().toISOString(),note:String(body.note||'').trim().slice(0,500),by:user.id,requestId:body.requestId};
 if(body.kind==='advance')entry.kind='advance';
 db.employeeLedger.push(entry);return {entry,duplicate:false};
}
