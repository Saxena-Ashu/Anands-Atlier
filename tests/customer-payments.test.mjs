import test from 'node:test';import assert from 'node:assert/strict';import {receiveCustomerPayment} from '../server/customer-payments.mjs';import {filterBills,paymentState} from '../src/lib/billing-list.js';
const order=()=>({id:'bill',store:'s1',amount:1000,paid:100,invoice:{revision:1,issuedAt:'2026-11-20T12:00:00Z',dueDate:'2026-11-23'}}),owner={id:'owner',role:'Owner'},body={requestId:'12345678-1234-1234',mode:'partial',amount:'250.50',method:'UPI',reference:'txn',expectedPaid:100,invoiceRevision:1};
test('Customer receipts add partial amounts, settle the remaining balance, and reject duplicate or stale changes',()=>{
 const bill=order();const first=receiveCustomerPayment(bill,body,owner);assert.equal(first.duplicate,false);assert.equal(bill.paid,350.5);assert.equal(first.payment.amount,250.5);
 assert.equal(receiveCustomerPayment(bill,body,owner).duplicate,true);assert.equal(bill.customerPayments.length,1);assert.equal(bill.paid,350.5);
 assert.throws(()=>receiveCustomerPayment(bill,{...body,amount:251},owner),{status:409});
 assert.throws(()=>receiveCustomerPayment(bill,{...body,requestId:'22345678-1234-1234'},owner),{status:409});
 const settlement=receiveCustomerPayment(bill,{...body,mode:'full',requestId:'32345678-1234-1234',expectedPaid:350.5},owner);assert.equal(settlement.payment.amount,649.5);assert.equal(bill.paid,1000);assert.equal(paymentState(bill),'settled');
 assert.throws(()=>receiveCustomerPayment(bill,{...body,requestId:'42345678-1234-1234',expectedPaid:1000},owner),{status:409});
});
test('Customer receipts validate money, roles, store scope and immutable invoice snapshots',()=>{
 for(const amount of ['',0,-1,900.01,1.234,Infinity])assert.throws(()=>receiveCustomerPayment(order(),{...body,amount},owner));
 for(const user of [{id:'sales',role:'Sales Staff',store:'s1'},{id:'tailor',role:'Tailor',store:'s1'},{id:'cashier',role:'Cashier',store:'s2'}])assert.throws(()=>receiveCustomerPayment(order(),body,user),{status:403});
 assert.throws(()=>receiveCustomerPayment(order(),{...body,invoiceRevision:2},owner),{status:409});assert.throws(()=>receiveCustomerPayment({...order(),invoice:null},body,owner),{status:409});
});
test('Billing filters combine payment state, issue dates, payment due dates and sorting',()=>{
 const a={...order(),id:'unpaid',paid:0,status:'Cutting'},b={...order(),id:'partial',paid:200,status:'Ready for trial',invoice:{revision:1,issuedAt:'2026-11-21T12:00:00Z',dueDate:'2026-11-22'}},c={...order(),id:'settled',paid:1000,status:'Delivered'},draft={...order(),id:'draft',invoice:null};const all=[a,b,c,draft],now=new Date('2026-11-23T12:00:00Z');
 assert.equal(filterBills(all,{},now).length,3);assert.deepEqual(filterBills(all,{payment:'partial'},now).map(o=>o.id),['partial']);assert.equal(filterBills(all,{payment:'outstanding'},now).length,2);assert.deepEqual(filterBills(all,{due:'overdue'},now).map(o=>o.id),['partial']);assert.deepEqual(filterBills(all,{due:'today'},now).map(o=>o.id),['unpaid']);assert.equal(filterBills(all,{payment:'settled',due:'overdue'},now).length,0);assert.equal(filterBills(all,{from:'2026-11-21',to:'2026-11-21',status:'Ready for trial'},now).length,1);assert.equal(filterBills(all,{sort:'balance'},now)[0].id,'unpaid');
});
