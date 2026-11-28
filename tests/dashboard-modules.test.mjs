import test from 'node:test';
import assert from 'node:assert/strict';
import {managementDashboard} from '../src/lib/dashboard-modules.js';
const orders=[
 {id:'old',store:'s1',customer:'Returning customer',phone:'+919999999999',created:'2026-01-01',due:'2026-11-20',status:'In stitching',amount:1000.10,paid:400,invoice:{issuedAt:'2026-01-02'},karigarPayments:[{employee:'k',amount:200,paid:50}]},
 {id:'new',store:'s1',customer:'Returning customer',phone:'+919999999999',created:'2026-11-21',status:'Ready for delivery',amount:500,paid:300,invoice:{issuedAt:'2026-11-21T19:00:00Z'}},
 {id:'quote',store:'s1',customer:'New customer',phone:'+919888888888',created:'2026-11-22',status:'Awaiting approval',amount:10000,paid:0},
 {id:'other',store:'s2',customer:'Other store',created:'2026-11-22',status:'Cutting',amount:9000,paid:0,invoice:{issuedAt:'2026-11-22'}},
 {id:'deleted',store:'s1',customer:'Deleted',created:'2026-11-22',status:'Cutting',amount:10000,paid:0,invoice:{},deletedAt:'2026-11-22'}
];
const data={employees:[{id:'a',role:'Cashier',store:'s1'},{id:'b',role:'Karigar',store:'s1'},{id:'owner',role:'Owner',store:'s1'},{id:'c',role:'Tailor',store:'s2'}],attendance:[{employee:'a',store:'s1',date:'2026-11-23',status:'Half day'},{employee:'c',store:'s2',date:'2026-11-23',status:'Present'},{employee:'owner',store:'s1',date:'2026-11-23',status:'Present'}],expenses:[{store:'s1',date:'2026-11-23',amount:20.10},{store:'s1',date:'2026-11-23',amount:10.20},{store:'s1',date:'2026-10-01',amount:90},{store:'s1',date:'2026-11-23',amount:1000,deletedAt:'2026-11-23'},{store:'s2',date:'2026-11-23',amount:999}],suppliers:[{id:'empty',store:'s1',name:'Empty supplier'}],purchases:[{store:'s1',supplier:'Old supplier',date:'2026-01-01',total:500,paid:150,payments:[{id:'p',date:'2026-11-23',amount:150}]},{store:'s1',supplier:'Deleted supplier',total:9000,paid:0,deletedAt:'2026-11-23'},{store:'s2',supplier:'Other supplier',total:700,paid:0}]};
test('Dashboard modules retain old outstanding work while period totals use transaction dates and store scope',()=>{
 const m=managementDashboard(data,orders,'s1','2026-11-23','2026-11-20','2026-11-23',true);
 assert.equal(m.customerDue,800.10);assert.equal(m.active.length,2);assert.equal(m.quotes.length,1);assert.equal(m.customers,2);assert.equal(m.overdue.length,1);assert.equal(m.ready.length,1);
 assert.equal(m.supplierDue,350);assert.equal(m.suppliers.length,2);assert.equal(m.periodSupplierPayments,150);assert.equal(m.periodExpenses,30.30);assert.equal(m.expenseCount,2);
 assert.equal(m.billedValue,500);assert.equal(m.receivedOnBills,300);assert.equal(m.periodBills.length,1);assert.equal(m.periodOrders.length,2);assert.equal(m.karigarDue,150);
 assert.equal(m.attendance.length,1);assert.deepEqual(m.unmarked.map(e=>e.id),['b']);
});
test('Cashier summaries exclude owner work fees; all-store and empty summaries remain valid',()=>{
 const cashier=managementDashboard(data,orders,'s1','2026-11-23','2026-11-20','2026-11-23',false);assert.equal(cashier.karigarDue,0);
 const all=managementDashboard(data,orders,'all','2026-11-23','2026-11-20','2026-11-23',true);assert.equal(all.customerDue,9800.10);assert.equal(all.supplierDue,1050);assert.equal(all.attendance.length,2);
 const empty=managementDashboard({},[],'all','2026-11-23','2026-11-20','2026-11-23',true);assert.equal(empty.customerDue,0);assert.equal(empty.billedValue,0);assert.equal(empty.suppliers.length,0);assert.equal(empty.unmarked.length,0);
});
