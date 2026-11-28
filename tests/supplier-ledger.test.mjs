import test from 'node:test';import assert from 'node:assert/strict';import {supplierLedgers,supplierStatement,expensePayment} from '../src/lib/supplier-ledger.js';
test('Supplier directories preserve empty accounts and group existing bills by supplier and store',()=>{
 const profiles=[{id:'p1',name:'Fabric House',store:'s1'},{id:'p2',name:'Buttons',store:'s1'},{id:'p3',name:'Fabric House',store:'s2'}];
 const bills=[{id:'a',supplier:'fabric   house',store:'s1',total:500,paid:100},{id:'b',supplier:'Fabric House',supplierId:'p3',store:'s2',total:200,paid:0},{id:'c',supplier:'Accessories',store:'s1',total:50,paid:0}];
 const all=supplierLedgers(profiles,bills,'all');assert.equal(all.length,4);assert.equal(all.find(p=>p.key==='p1').bills.length,1);assert.equal(all.find(p=>p.key==='p2').bills.length,0);assert.equal(all.find(p=>p.key==='p1').paid,100);assert.ok(supplierLedgers(profiles,bills,'s1').every(p=>p.store==='s1'));
});
test('Supplier statement carries an opening balance and includes payments by payment date',()=>{
 const bills=[{id:'a',billNumber:'A',date:'2026-11-01',total:1000,paid:600,payments:[{id:'p1',date:'2026-11-02',amount:200,method:'Cash'},{id:'p2',date:'2026-11-20',amount:400,method:'Online'}]},{id:'b',billNumber:'B',date:'2026-11-22',total:300,paid:0,payments:[]}];
 const statement=supplierStatement(bills,{from:'2026-11-15',to:'2026-11-23'});assert.equal(statement.opening,800);assert.equal(statement.debit,300);assert.equal(statement.credit,400);assert.equal(statement.closing,700);assert.deepEqual(statement.rows.map(r=>r.balance),[400,700]);assert.equal(supplierStatement(bills).closing,700);
 assert.equal(expensePayment('Card'),'CC');assert.equal(expensePayment('UPI'),'Current Account');assert.equal(expensePayment('Bank transfer'),'Current Account');assert.equal(expensePayment('Cash'),'Cash');assert.equal(expensePayment('Other'),'Other');
});
