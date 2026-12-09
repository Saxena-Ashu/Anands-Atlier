import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {seed} from './fixture-data.mjs';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-finance-'));
fs.writeFileSync(path.join(dir,'atelier.json'),JSON.stringify(seed));
const child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,STORAGE_DRIVER:'json',NODE_ENV:'test',PORT:'3141',DATA_DIR:dir,PUBLIC_APP_URL:''},stdio:['ignore','pipe','pipe']});
const ready=new Promise((resolve,reject)=>{child.stdout.on('data',d=>{if(d.toString().includes('http://'))resolve()});child.stderr.on('data',d=>reject(Error(d.toString())));child.on('error',reject)});
async function call(endpoint,body,cookie){const r=await fetch('http://127.0.0.1:3141/api/'+endpoint,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
await test('Store expenses and supplier billing preserve ledgers and staff privacy',async t=>{try{await ready;
const owner=(await call('login',{id:'e1',pin:'1234'})).cookie,cashier=(await call('login',{id:'e2',pin:'1234'})).cookie,other=(await call('login',{id:'e3',pin:'1234'})).cookie,sales=(await call('login',{id:'e7',pin:'1234'})).cookie,tailor=(await call('login',{id:'e5',pin:'1234'})).cookie;
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let expense,bill;
await t.test('Incoming and outgoing payments preserve direction, payment mode and store permissions',async()=>{
 const body={store:'s1',date:today,title:'Store receipt',category:'Other',amount:350,method:'Current Account',direction:'in'};
 const received=await call('expenses',body,cashier);assert.equal(received.status,200);assert.equal(received.data.direction,'in');assert.equal(received.data.method,'Current Account');
 assert.equal((await call('expenses',{...body,direction:'invalid'},cashier)).status,400);
 assert.equal((await call('expenses',{...body,store:'s2'},cashier)).status,403);
 const updated=await call('expenses',{...body,id:received.data.id,revision:received.data.revision,method:'CC'},cashier);assert.equal(updated.status,200);assert.equal(updated.data.direction,'in');
 const outgoing=await call('expenses',{...body,direction:'out',method:'Cash'},cashier);assert.equal(outgoing.data.direction,'out');
 await call('expenses/delete',{id:updated.data.id,revision:updated.data.revision},cashier);await call('expenses/delete',{id:outgoing.data.id,revision:outgoing.data.revision},cashier);
});
await t.test('Expense amounts are validated and store boundaries apply',async()=>{
 const body={store:'s1',date:today,title:'Store rent',category:'Rent',amount:12500,method:'Bank transfer',payee:'Landlord',reference:'RENT-01'};
 assert.equal((await call('expenses',body,sales)).status,403);assert.equal((await call('expenses',body,other)).status,403);
 for(const amount of ['',-1,0,'abc',12.345])assert.equal((await call('expenses',{...body,amount},cashier)).status,400);
 expense=await call('expenses',body,cashier);assert.equal(expense.status,200);assert.equal(expense.data.amount,12500);
 assert.equal((await call('expenses',{...body,id:expense.data.id,revision:1,amount:12000},other)).status,403);
 const edited=await call('expenses',{...body,id:expense.data.id,revision:1,amount:12000},owner);assert.equal(edited.status,200);expense=edited;
 assert.equal((await call('expenses',{...body,id:expense.data.id,revision:1,amount:100},cashier)).status,409);
 assert.ok((await call('expenses',null,other)).data.every(r=>r.store==='s2'));
 assert.ok(!(await call('expenses',null,other)).data.some(r=>r.id===expense.data.id));
});
await t.test('Supplier bills calculate item prices on the server and detect duplicates',async()=>{
 const body={store:'s1',date:today,supplier:'Cloth supplier',billNumber:'SUP-001',phone:'+918439364075',due:today,items:[{description:'Linen',quantity:3.75,unit:'Metres',rate:400},{description:'Buttons',quantity:12,unit:'Pieces',rate:5}],total:1,paid:99999};
 assert.equal((await call('purchases',body,tailor)).status,403);assert.equal((await call('purchases',body,other)).status,403);
 assert.equal((await call('purchases',{...body,phone:'+91843936407'},cashier)).status,400);
 bill=await call('purchases',body,cashier);assert.equal(bill.status,200);assert.equal(bill.data.total,1560);assert.equal(bill.data.paid,0);assert.deepEqual(bill.data.payments,[]);
 assert.equal((await call('purchases',body,owner)).status,409);
 assert.equal((await call('purchases',{...body,store:'s2'},other)).status,200);
 for(const item of [{description:'',quantity:1,unit:'Pieces',rate:10},{description:'Cloth',quantity:-1,unit:'Metres',rate:10},{description:'Cloth',quantity:1.2345,unit:'Metres',rate:10},{description:'Cloth',quantity:1,unit:'Metres',rate:1.234}])assert.equal((await call('purchases',{...body,billNumber:'BAD',items:[item]},cashier)).status,400);
});
await t.test('Payments are incremental, idempotent and cannot overpay or cross stores',async()=>{
 const payment={id:bill.data.id,amount:500,date:today,method:'UPI',reference:'UPI-001',requestId:'qa-first-payment-001'};
 assert.equal((await call('purchases/payment',payment,other)).status,403);assert.equal((await call('purchases/payment',payment,sales)).status,403);
 let paid=await call('purchases/payment',payment,cashier);assert.equal(paid.status,200);assert.equal(paid.data.paid,500);
 const cashbook=(await call('expenses',null,cashier)).data;assert.equal(cashbook.find(r=>r.billId===bill.data.id).amount,500);assert.ok(cashbook.every(r=>r.store==='s1'));
 assert.deepEqual(cashbook,(await call('data',null,cashier)).data.expenses);
 const duplicate=await call('purchases/payment',payment,cashier);assert.equal(duplicate.status,200);assert.equal(duplicate.data.paid,500);assert.equal(duplicate.data.payments.length,1);
 assert.equal((await call('purchases/payment',{...payment,requestId:'qa-overpay-payment-002',amount:1061},owner)).status,400);
 assert.equal((await call('purchases/delete',{id:bill.data.id,revision:0},owner)).status,409);
 assert.equal((await call('purchases',{...bill.data,revision:paid.data.revision,items:[{description:'Reduced bill',quantity:1,rate:100,unit:'Pieces'}]},owner)).status,400);
 paid=await call('purchases/payment',{...payment,requestId:'qa-final-payment-003',amount:1060},owner);assert.equal(paid.status,200);assert.equal(paid.data.paid,1560);assert.equal(paid.data.payments.length,2);
 assert.equal((await call('purchases/payment',{...payment,requestId:'qa-extra-payment-004',amount:1},cashier)).status,400);
});
await t.test('Store payments support CC, Online and Cash; each supplier has an independent store-scoped ledger',async()=>{
 for(const method of ['CC','Online','Cash']){const result=await call('expenses',{store:'s1',date:today,title:'Expense '+method,amount:100,category:'Other',method},cashier);assert.equal(result.status,200);assert.equal(result.data.method,method)}
 const profile={store:'s1',name:'Fabric House',phone:'+918439364075',address:'Market Road'};
 assert.equal((await call('suppliers',profile,sales)).status,403);assert.equal((await call('suppliers',profile,other)).status,403);
 const supplier=await call('suppliers',profile,cashier);assert.equal(supplier.status,200);assert.equal(supplier.data.phone,'+918439364075');
 assert.equal((await call('suppliers',{...profile,name:'fabric   house'},owner)).status,409);
 const second=await call('suppliers',{...profile,name:'Button Supplies'},owner);assert.equal(second.status,200);
 const outside=await call('suppliers',{...profile,store:'s2'},other);assert.equal(outside.status,200);
 assert.equal((await call('suppliers',null,cashier)).data.length,2);assert.equal((await call('suppliers',null,other)).data.length,1);assert.equal((await call('suppliers',null,tailor)).status,403);
 const fields={store:'s1',date:today,supplier:'Ignored client label',supplierId:supplier.data.id,billNumber:'LEDGER-001',items:[{description:'Silk',quantity:2,unit:'Metres',rate:300}]};
 const created=await call('purchases',fields,cashier);assert.equal(created.status,200);assert.equal(created.data.supplier,'Fabric House');assert.equal(created.data.supplierId,supplier.data.id);assert.equal(created.data.total,600);
 assert.equal((await call('purchases',{...fields,supplierId:outside.data.id,billNumber:'BAD-STORE'},cashier)).status,400);
 const paid=await call('purchases/payment',{id:created.data.id,requestId:'supplier-ledger-pay-001',date:today,amount:100,method:'Online'},cashier);assert.equal(paid.status,200);assert.equal(paid.data.paid,100);
 assert.equal((await call('data',null,sales)).data.suppliers.length,0);
 const scoped=(await call('data',null,cashier)).data;assert.ok(scoped.suppliers.every(s=>s.store==='s1'));assert.equal(scoped.purchases.find(p=>p.id===created.data.id).payments.length,1);
})

await t.test('Views and persisted data retain the correct stores and restrict non-financial roles',async()=>{
 for(const cookie of [sales,tailor]){const view=await call('data',null,cookie);assert.deepEqual(view.data.expenses,[]);assert.deepEqual(view.data.purchases,[]);assert.equal((await call('purchases',null,cookie)).status,403);assert.equal((await call('expenses',null,cookie)).status,403)}
 const view=await call('data',null,cashier);assert.ok(view.data.purchases.every(r=>r.store==='s1'));assert.equal(view.data.purchases.find(record=>record.id===bill.data.id).paid,1560);
 assert.equal((await call('expenses/delete',{id:expense.data.id,revision:1},owner)).status,409);
 assert.equal((await call('expenses/delete',{id:expense.data.id,revision:expense.data.revision},cashier)).status,200);
 assert.ok(!(await call('expenses',null,cashier)).data.some(record=>record.id===expense.data.id));
 const saved=JSON.parse(fs.readFileSync(path.join(dir,'atelier.json'),'utf8'));assert.ok(saved.expenses.find(record=>record.id===expense.data.id).deletedAt);assert.equal(saved.expenses.find(record=>record.id===expense.data.id).history[0].previous.amount,12500);assert.equal(saved.purchases.find(r=>r.id===bill.data.id).payments.reduce((n,p)=>n+p.amount,0),1560);
});
await t.test('Supplier bills accept a plain total without item rows and protect amounts already paid',async()=>{
 const fields={store:'s1',date:today,supplier:'Total-only supplier',billNumber:'TOTAL-001',total:1250.50,notes:'Supplier invoice total'};
 for(const total of ['',0,-1,'abc',1.234])assert.equal((await call('purchases',{...fields,total},cashier)).status,400);
 assert.equal((await call('purchases',fields,other)).status,403);
 const result=await call('purchases',fields,cashier);assert.equal(result.status,200);assert.equal(result.data.total,1250.50);assert.deepEqual(result.data.items,[]);
 const payment=await call('purchases/payment',{id:result.data.id,requestId:'plain-total-payment-001',date:today,method:'Cash',amount:500},cashier);assert.equal(payment.status,200);
 assert.equal((await call('purchases',{...fields,id:result.data.id,revision:payment.data.revision,total:499},cashier)).status,400);
 const edited=await call('purchases',{...fields,id:result.data.id,revision:payment.data.revision,total:1000},cashier);assert.equal(edited.status,200);assert.equal(edited.data.paid,500);
});
await t.test('Supplier edits keep bills linked; deletes archive bills and payments and enforce store access',async()=>{
 const profiles=(await call('suppliers',null,cashier)).data;
 const supplier=profiles.find(s=>s.name==='Fabric House');
 const edit={...supplier,name:'General Supplies',address:'Updated market address'};
 assert.equal((await call('suppliers',edit,other)).status,403);
 assert.equal((await call('suppliers',{...edit,name:'Button Supplies'},owner)).status,409);
 const renamed=await call('suppliers',edit,owner);assert.equal(renamed.status,200);
 assert.equal((await call('suppliers',edit,owner)).status,409);
 const linked=(await call('purchases',null,cashier)).data.find(b=>b.supplierId===supplier.id);
 assert.equal(linked.supplier,'General Supplies');assert.equal(linked.paid,100);
 assert.equal((await call('purchases',{...linked,notes:'Updated item notes'},owner)).status,200);
 assert.equal((await call('suppliers/delete',{id:supplier.id,revision:renamed.data.revision},other)).status,403);
 assert.equal((await call('suppliers/delete',{id:supplier.id,revision:1},owner)).status,409);
 assert.equal((await call('suppliers/delete',{id:supplier.id,revision:renamed.data.revision},owner)).status,200);
 assert.ok(!(await call('purchases',null,cashier)).data.some(b=>b.id===linked.id));
 assert.ok(!(await call('suppliers',null,cashier)).data.some(s=>s.id===supplier.id));
 const legacy=await call('suppliers',{store:'s1',originalName:'Cloth supplier',name:'Legacy General Supplies',address:'Market'},owner);assert.equal(legacy.status,200);
 const old=(await call('purchases',null,cashier)).data.find(b=>b.id===bill.data.id);assert.equal(old.supplierId,legacy.data.id);assert.equal(old.paid,1560);
 assert.equal((await call('purchases/delete',{id:old.id,revision:old.revision},cashier)).status,200);
 const empty=profiles.find(s=>s.name==='Button Supplies');assert.equal((await call('suppliers/delete',{id:empty.id,revision:empty.revision},owner)).status,200);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,'atelier.json'),'utf8'));
 assert.ok(saved.purchases.find(b=>b.id===linked.id).deletedAt);assert.equal(saved.purchases.find(b=>b.id===linked.id).payments[0].amount,100);
 assert.ok(saved.purchases.find(b=>b.id===old.id).deletedAt);assert.equal(saved.purchases.find(b=>b.id===old.id).payments.length,2);
 assert.ok(saved.suppliers.find(s=>s.id===supplier.id).history[0].previous.name==='Fabric House');
});
}finally{child.kill();await new Promise(r=>child.once('exit',r));if(path.dirname(dir)===os.tmpdir()&&path.basename(dir).startsWith('atelier-finance-'))fs.rmSync(dir,{recursive:true,force:true})}});
