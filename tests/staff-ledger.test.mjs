import test from 'node:test';
import assert from 'node:assert/strict';
import {cashbookRows,staffLedgerRows} from '../shared/staff-ledger.mjs';
import {addStaffLedgerEntry} from '../server/staff-ledger.mjs';
import {settleKarigarBatch} from '../server/karigar-settlement.mjs';
const owner={id:'owner',role:'Owner'};
function fixture(){return {employees:[{id:'k',name:'Karigar',role:'Karigar',store:'s1'},{id:'staff',name:'Staff',role:'Tailor',store:'s1'}],orders:[{id:'a',store:'s1',customer:'Customer',created:'2026-01-01T00:00:00Z',garment:'Shirt',paid:300,customerPayments:[{id:'receipt',amount:200,method:'Current Account',at:'2026-01-02T20:00:00Z'}],karigarPayments:[{employee:'k',amount:500,paid:100,history:[{amount:500,paid:0,at:'2026-01-01T00:00:00Z'},{paid:100,at:'2026-01-02T00:00:00Z',method:'Cash'},{amount:500,paid:100,at:'2026-01-03T00:00:00Z'}]}]},{id:'b',store:'s1',customer:'Customer',created:'2026-01-01T00:00:00Z',garment:'Pants',paid:0,karigarPayments:[{employee:'k',itemId:'pants',amount:700,paid:0,history:[]}]}],expenses:[]}}
test('Receipts and work payments appear once in the cashbook, with India dates and historical advances',()=>{
 const data=fixture(),rows=cashbookRows(data);assert.equal(rows.filter(r=>r.direction==='in').reduce((n,r)=>n+r.amount,0),300);assert.equal(rows.filter(r=>r.direction==='out').reduce((n,r)=>n+r.amount,0),100);
 assert.equal(rows.find(r=>r.id.endsWith(':receipt')).date,'2026-01-03');assert.ok(rows.every(r=>r.linked));assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 assert.equal(staffLedgerRows(data).filter(r=>r.type==='due').reduce((n,r)=>n+r.amount,0),1200);
});
test('Bulk settlement is atomic across work fees, records Cash out, and retries do not double pay',()=>{
 const data=fixture(),body={requestId:'bulk-payment-test-1234',method:'Cash',rows:[{id:'a',employee:'k',expectedPaid:100,expectedAmount:500},{id:'b',employee:'k',itemId:'pants',expectedPaid:0,expectedAmount:700}]},before=structuredClone(data);
 assert.throws(()=>settleKarigarBatch(data,{...body,rows:[body.rows[0],{...body.rows[1],expectedAmount:999}]},owner),e=>e.status===409);assert.deepEqual(data,before);
 const result=settleKarigarBatch(data,body,owner);assert.equal(result.total,1100);assert.equal(result.count,2);
 assert.equal(settleKarigarBatch(data,body,owner).duplicate,true);assert.equal(cashbookRows(data).filter(r=>r.direction==='out').reduce((n,r)=>n+r.amount,0),1200);
 assert.throws(()=>settleKarigarBatch(data,{...body,method:'CC'},owner),e=>e.status===409);
 assert.throws(()=>settleKarigarBatch(data,body,{role:'Cashier'}),e=>e.status===403);
});
test('Employee ledger records dues and payments with access and retry protection',()=>{
 const data=fixture(),date='2026-01-01',base={employee:'staff',requestId:'employee-due-test-1234',date,type:'due',amount:1000,note:'Wages'};
 data.employees.push({id:'owner',role:'Owner',store:'all'});assert.throws(()=>addStaffLedgerEntry(data,{...base,employee:'owner'},owner),e=>e.status===404);
 addStaffLedgerEntry(data,base,owner);const payment={...base,type:'payment',amount:400,method:'CC',requestId:'employee-paid-test-1234'};
 addStaffLedgerEntry(data,payment,owner);assert.equal(addStaffLedgerEntry(data,payment,owner).duplicate,true);
 assert.throws(()=>addStaffLedgerEntry(data,{...payment,amount:500},owner),e=>e.status===409);
 assert.throws(()=>addStaffLedgerEntry(data,payment,{role:'Tailor'}),e=>e.status===403);
 const rows=staffLedgerRows(data).filter(r=>r.employee==='staff');assert.equal(rows.reduce((n,r)=>n+(r.type==='due'?r.amount:-r.amount),0),600);
 assert.equal(cashbookRows(data).find(r=>r.employee==='staff').method,'CC');
});
