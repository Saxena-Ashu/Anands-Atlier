import { seed } from './fixture-data.mjs';
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-test-'))
seed.employees.push({id:'password-test',name:'Password Test',role:'Sales Staff',store:'s1',pin:'Temporary123!',mustChangePassword:true,passwordExpiresAt:new Date(Date.now()+900000).toISOString()});
fs.writeFileSync(path.join(directory,'atelier.json'),JSON.stringify(seed));
const port=3109,base=`http://127.0.0.1:${port}/api/`
const processHandle=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,STORAGE_DRIVER:'json',NODE_ENV:'test',PORT:String(port),DATA_DIR:directory,PUBLIC_APP_URL:''},stdio:['ignore','pipe','pipe']})
const ready=new Promise((resolve,reject)=>{processHandle.stdout.on('data',chunk=>{if(chunk.toString().includes('http://'))resolve()});processHandle.on('error',reject);processHandle.stderr.on('data',d=>reject(Error(d.toString())))})
async function request(endpoint,body,cookie){const r=await fetch(base+endpoint,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
async function login(id){return (await request('login',{id,pin:'1234'})).cookie}
await test('Complete tailoring workflow, live stream, persistence and access boundaries',async t=>{await ready;try{
await t.test('Unauthenticated users cannot read private records',async()=>{assert.equal((await request('data')).status,401)})
await t.test('Public health identifies support for automatic offer sharing without exposing private data',async()=>{const health=await request('health');assert.equal(health.status,200);assert.equal(health.data.features.automaticOfferSharing,true);assert.ok(!JSON.stringify(health.data).includes('mongodb+srv:'))});
await t.test('Temporary-password users must change credentials before accessing the workspace',async()=>{
 const signIn=await request('login',{id:'password-test',pin:'Temporary123!'});assert.equal(signIn.status,200);assert.equal(signIn.data.mustChangePassword,true);
 assert.equal((await request('data',null,signIn.cookie)).status,403);
 assert.equal((await request('me',null,signIn.cookie)).status,200);
 assert.equal((await request('password/change',{currentPassword:'wrong',newPassword:'NewPassword123!'},signIn.cookie)).status,400);
 const changed=await request('password/change',{currentPassword:'Temporary123!',newPassword:'NewPassword123!'},signIn.cookie);assert.equal(changed.status,200);assert.equal(changed.data.mustChangePassword,undefined);
 assert.equal((await request('data',null,signIn.cookie)).status,200);
 assert.equal((await request('login',{id:'password-test',pin:'Temporary123!'})).status,401);
 assert.equal((await request('login',{id:'password-test',pin:'NewPassword123!'})).status,200);
});
const owner=await login('e1'),employee=await login('e7'),manager=await login('e2'),tailor=await login('e5'),otherManager=await login('e3')
await t.test('Store-scoped employee data omits secrets and other stores',async()=>{const {data}=await request('data',null,employee);assert.equal(data.stores.length,1);assert.ok(data.orders.every(o=>o.store==='s1'));assert.ok(data.employees.every(e=>!e.pin&&!e.pinHash))})
await t.test('Only authorised managers can view store pairing state',async()=>{assert.equal((await request('whatsapp?store=s1',null,employee)).status,403);assert.equal((await request('whatsapp?store=s2',null,manager)).status,403);const session=await request('whatsapp?store=s1',null,manager);assert.equal(session.data.state,'disconnected');assert.equal(session.data.qr,undefined)});
await t.test('Attendance is scoped to the store and can be corrected',async()=>{
  const date='2025-01-02';
  const entries={e7:'Half day'};
  assert.equal((await request('attendance',{store:'s1',date,entries},employee)).status,403);
  assert.equal((await request('attendance',{store:'s1',date,entries},otherManager)).status,403);
  assert.equal((await request('attendance',{store:'s1',date,entries},manager)).status,200);
  assert.equal((await request('attendance',{store:'s1',date,entries:{e7:'Present'}},manager)).status,200);
  const records=(await request('data',null,manager)).data.attendance;
  assert.equal(records.length,1);
  assert.equal(records[0].status,'Present');
  assert.deepEqual((await request('data',null,employee)).data.attendance,[]);
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
  assert.equal((await request('attendance',{store:'s1',date:today,entries:{e7:'Absent'}},manager)).status,200);
  assert.equal((await request('attendance',{store:'s1',date:today,entries:{e7:'Present'}},owner)).status,200);
  const corrected=(await request('data',null,owner)).data.attendance.filter(r=>r.date===today&&r.employee==='e7');
  assert.equal(corrected.length,1);assert.equal(corrected[0].status,'Present');assert.equal(corrected[0].markedBy,'e1');
  const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8'));
  assert.ok(saved.attendanceHistory.some(r=>r.date===today&&r.employee==='e7'&&r.status==='Absent'&&r.newStatus==='Present'));
});
let order
await t.test('Employee creates a measurement quotation',async()=>{const r=await request('orders',{customer:'Workflow Test',phone:'+919999999999',garment:'Test linen kurta',store:'s1',due:'2026-11-12',fabric:'Customer supplied linen',amount:5000,paid:1000,measurements:{Chest:40,Waist:34}},employee);assert.equal(r.status,200);order=r.data;assert.equal(order.status,'Awaiting approval');assert.equal(order.tracking.length,16);assert.equal(order.invoice,null);assert.equal(order.quotationAmount,5000)})
await t.test('Quotation and customer updates reject invalid country-specific phone lengths',async()=>{
 assert.equal((await request('orders',{customer:'Invalid phone',phone:'+91843936407',garment:'Kurta',store:'s1',due:'2026-12-12',fabric:'Linen',amount:1000,paid:0},employee)).status,400);
 assert.equal((await request('customer/edit',{id:order.id,customer:order.customer,phone:'+91843936407'},employee)).status,400);
 assert.equal((await request('quotation/edit',{id:order.id,customer:order.customer,phone:'+91843936407'},employee)).status,400);
 assert.equal((await request('data',null,owner)).data.orders.find(o=>o.id===order.id).phone,order.phone);
});
await t.test('A pending quotation can be edited with custom measurements and saved units',async()=>{
 const edited=await request('quotation/edit',{id:order.id,customer:order.customer,phone:order.phone,garment:order.garment,fabric:'Updated linen',due:order.due,amount:5000,paid:1000,notes:'QA edited quote',measurements:{Chest:101.6,'Collar depth':5.08},measurementUnit:'cm'},employee);
 assert.equal(edited.status,200);assert.equal(edited.data.measurementUnit,'cm');assert.equal(edited.data.measurements['Collar depth'],5.08);assert.equal(edited.data.notes,'QA edited quote');
});
await t.test('Employee cannot assign; another store manager cannot read or update it',async()=>{assert.equal((await request('order',{id:order.id,status:'Cutting',tailor:'e5'},employee)).status,403);assert.equal((await request('order',{id:order.id,status:'Cutting',tailor:'e5'},otherManager)).status,403)})
const controller=new AbortController();const eventResponse=await fetch(base+'events',{headers:{Cookie:owner},signal:controller.signal});const reader=eventResponse.body.getReader();await reader.read()
await t.test('Manager approves final price and assigns a tailor; SSE publishes it',async()=>{const r=await request('order',{id:order.id,status:'Cutting',tailor:'e5',amount:5500,paid:1000},manager);assert.equal(r.status,200);assert.equal(r.data.amount,5500);assert.equal(r.data.invoice.total,5500);assert.equal(r.data.invoice.quotationAmount,5000);assert.ok(r.data.invoice.number.startsWith('AA/'));assert.ok(r.data.invoiceToken);order=r.data;const {value}=await reader.read();assert.ok(new TextDecoder().decode(value).includes(order.id));assert.ok(new TextDecoder().decode(value).includes('Cutting'))})
controller.abort()
await t.test('Issued bills lock non-owner quotation and customer edits while owner corrections update the bill',async()=>{
 assert.equal((await request('quotation/edit',{id:order.id},manager)).status,409);
 const originalPhone=order.invoice.customer.phone;
 assert.equal((await request('customer/edit',{id:order.id,customer:order.customer,phone:'+919999999996',customerAddress:'Updated customer address'},manager)).status,409);
 const changed=await request('customer/edit',{id:order.id,customer:order.customer,phone:'+919999999996',customerAddress:'Updated customer address'},owner);
 assert.equal(changed.status,200);assert.equal(changed.data.phone,'+919999999996');assert.notEqual(changed.data.invoice.customer.phone,originalPhone);assert.equal(changed.data.invoice.customer.phone,'+919999999996');
});
await t.test('Assigned tailor updates work; customers see no personal details',async()=>{assert.equal((await request('order',{id:order.id,status:'In stitching'},tailor)).status,200);const r=await request('public?code='+order.tracking);assert.equal(r.status,200);assert.equal(r.data.status,'In stitching');assert.equal(r.data.customer,undefined);assert.equal(r.data.phone,undefined);assert.equal(r.data.amount,undefined)})
await t.test('Token upload, invalid tracking, store limit and payment validation',async()=>{assert.equal((await request('reference',{token:order.uploadToken,image:'data:image/png;base64,iVBORw0KGgo='})).status,200);assert.equal((await request('public?code=invalid')).status,404);assert.equal((await request('stores',{name:'Fourth store'},owner)).status,400);assert.equal((await request('order',{id:order.id,paid:99999},manager)).status,400)})
await t.test('Owner can edit store details; rejected payments do not partially change an order',async()=>{assert.equal((await request('stores',{id:'s1',name:'Banjara Hills Atelier',address:'Hyderabad'},owner)).status,200);assert.equal((await request('stores',{id:'s1',name:'Forbidden'},employee)).status,403);assert.equal((await request('order',{id:order.id,status:'Delivered',paid:99999},manager)).status,400);const publicOrder=await request('public?code='+order.tracking);assert.equal(publicOrder.data.status,'In stitching');const records=(await request('data',null,owner)).data;assert.ok(records.messages.filter(m=>m.orderId===order.id).every(m=>['waiting_connection','waiting_public_url'].includes(m.state)))});
await t.test('Customer suggestions attach to the order, and invoice link returns the final price',async()=>{let response=await request('reference',{token:order.uploadToken,suggestion:'Boat neckline and three-quarter sleeves please.'});assert.equal(response.status,200);const record=(await request('data',null,manager)).data.orders.find(o=>o.id===order.id);assert.equal(record.referenceSubmissions.at(-1).suggestion,'Boat neckline and three-quarter sleeves please.');const bill=await request('invoice?token='+order.invoiceToken);assert.equal(bill.status,200);assert.equal(bill.data.total,5500);assert.equal(bill.data.balance,4500);assert.equal(bill.data.items[0].quantity,1);assert.equal((await request('invoice?token='+order.uploadToken)).status,404);const previous=record.invoice.number;const updated=await request('order',{id:order.id,paid:2000},manager);assert.equal(updated.data.invoice.number,previous);assert.equal(updated.data.invoice.balance,3500);assert.equal(updated.data.quotationAmount,5000)});
await t.test('Manual reminders report a disconnected store immediately',async()=>{assert.equal((await request('whatsapp/send',{orderId:order.id,kind:'reminder'},otherManager)).status,403);assert.equal((await request('whatsapp/send',{orderId:order.id,kind:'reminder'},employee)).status,403);const message=await request('whatsapp/send',{orderId:order.id,kind:'reminder'},manager);assert.equal(message.status,409);assert.match(message.data.error,/Connect this store/);const view=(await request('data',null,manager)).data.messages.find(m=>m.event==='Payment reminder'&&m.orderId===order.id);assert.equal(view.store,'s1');assert.equal(view.to,undefined);assert.equal(view.text,undefined)});
await t.test('New team roles enforce sales billing and karigar production boundaries',async()=>{
  const member=await request('employees',{name:'Test Karigar',store:'s1',role:'Karigar',pin:'1234'},owner);
  assert.equal(member.status,200);
  const team=(await request('data',null,owner)).data.employees;
  const artisan=team.find(e=>e.name==='Test Karigar');
  assert.ok(artisan);
  const karigar=await login(artisan.id);
  assert.equal((await request('orders',{customer:'Blocked'},karigar)).status,403);
  assert.equal((await request('order',{id:order.id,tailor:artisan.id,karigarFee:700,status:'In stitching'},manager)).status,200);
  assert.equal((await request('order',{id:order.id,status:'Ready for trial'},karigar)).status,403);
  assert.equal((await request('order',{id:order.id,status:'Delivered'},karigar)).status,403);
  assert.equal((await request('order',{id:order.id,status:'In stitching'},employee)).status,403);
  await request('order',{id:order.id,status:'In stitching'},manager);
});
await t.test('Sales staff see only their own clients, including edit and sharing boundaries',async()=>{
  await request('employees',{name:'Second sales',store:'s1',role:'Sales Staff',pin:'1234'},owner);
  const member=(await request('data',null,owner)).data.employees.find(e=>e.name==='Second sales');
  const second=await login(member.id);
  const created=await request('orders',{customer:'Private client',phone:'+919999999998',garment:'Kurta',store:'s1',due:'2026-12-12',fabric:'Linen',amount:1000,paid:0,createdBy:'e7'},second);
  assert.equal(created.status,200);
  assert.equal(created.data.createdBy,member.id);
  assert.ok(!(await request('data',null,employee)).data.orders.some(o=>o.id===created.data.id));
  assert.ok((await request('data',null,second)).data.orders.every(o=>o.createdBy===member.id));
  assert.equal((await request('customer/edit',{id:created.data.id,customer:'Changed',phone:'+919999999998'},employee)).status,403);
  assert.equal((await request('whatsapp/send',{orderId:created.data.id,kind:'reference'},employee)).status,403);
});
await t.test('Sales scope includes only own pending and billed quotations, customer history and live data',async()=>{
 const second=(await request('data',null,owner)).data.employees.find(e=>e.name==='Second sales');
 const secondCookie=await login(second.id);
 const samePhone=(await request('data',null,employee)).data.orders.find(o=>o.id===order.id).phone;
 const privateQuote=await request('orders',{customer:'Shared phone private customer',phone:samePhone,garment:'Private jacket',store:'s1',due:'2026-12-12',fabric:'Wool',amount:1200,paid:0},secondCookie);
 assert.equal(privateQuote.status,200);
 const privateBill=await request('order',{id:privateQuote.data.id,tailor:'e5',status:'Cutting',amount:1200},manager);assert.equal(privateBill.status,200);
 const ownPending=await request('orders',{customer:'Own pending customer',phone:samePhone,garment:'Kurta',store:'s1',due:'2026-12-12',fabric:'Linen',amount:1000,paid:0,createdBy:second.id},employee);assert.equal(ownPending.status,200);
 const scoped=(await request('data',null,employee)).data;
 assert.ok(scoped.orders.every(o=>o.createdBy==='e7'));assert.ok(scoped.orders.some(o=>o.id===order.id&&o.invoice));assert.ok(scoped.orders.some(o=>o.id===ownPending.data.id&&!o.invoice));assert.ok(!scoped.orders.some(o=>o.id===privateQuote.data.id));
 assert.equal((await request('quotation/edit',{id:privateQuote.data.id},employee)).status,403);
 assert.equal((await request('customer/edit',{id:ownPending.data.id,customer:'Own updated customer',phone:samePhone},employee)).status,200);
 assert.equal((await request('data',null,owner)).data.orders.find(o=>o.id===privateQuote.data.id).customer,'Shared phone private customer');
 const streamAbort=new AbortController();
 try{
  const response=await fetch(base+'events',{headers:{Cookie:employee},signal:streamAbort.signal});const streamReader=response.body.getReader();const first=await streamReader.read();const snapshot=JSON.parse(new TextDecoder().decode(first.value).replace(/^data: /,'').trim());
  assert.ok(snapshot.orders.every(o=>o.createdBy==='e7'));assert.ok(!snapshot.orders.some(o=>o.id===privateQuote.data.id));
 }finally{streamAbort.abort()}
});
await t.test('Owner records per-work karigar payments and only the assigned karigar sees them',async()=>{
  const artisan=(await request('data',null,owner)).data.employees.find(e=>e.name==='Test Karigar');
  const karigar=await login(artisan.id);
  assert.equal((await request('karigar-payment',{id:order.id,amount:700,paid:300,note:'Advance'},manager)).status,403);
  assert.equal((await request('karigar-payment',{id:order.id,amount:700,paid:300,note:'Advance'},owner)).status,200);
  const own=(await request('data',null,karigar)).data.orders.find(o=>o.id===order.id);
  assert.ok(own);
  assert.equal(own.karigarPayments[0].amount,700);
  assert.equal(own.karigarPayments[0].paid,300);
  assert.equal((await request('karigar-payment',{id:order.id,amount:700,paid:700},karigar)).status,403);
  assert.equal((await request('data',null,manager)).data.orders.find(o=>o.id===order.id).karigarPayments,undefined);
  assert.equal((await request('karigar-payment',{id:order.id,amount:700,paid:800},owner)).status,400);
});
await t.test('Tailors delegate only their work, preserve prices and payments, and retain progress access',async()=>{
 const artisan=(await request('data',null,owner)).data.employees.find(e=>e.name==='Test Karigar');
 const karigar=await login(artisan.id);
 const saved=(await request('data',null,owner)).data.orders.find(o=>o.id===order.id);
 assert.equal((await request('order',{id:order.id,tailor:artisan.id,karigarFee:800},tailor)).status,403);
 assert.equal((await request('order',{id:order.id,tailor:'e5'},manager)).status,200);
 for(const fee of ['',0,-1,1.234,'abc',299])assert.equal((await request('order',{id:order.id,tailor:artisan.id,karigarFee:fee},tailor)).status,400);
 assert.equal((await request('data',null,owner)).data.orders.find(o=>o.id===order.id).tailor,'e5');
 assert.equal((await request('order',{id:order.id,tailor:artisan.id,karigarFee:850,paid:0},tailor)).status,403);
 const assigned=await request('order',{id:order.id,tailor:artisan.id,karigarFee:850},tailor);
 assert.equal(assigned.status,200);assert.equal(assigned.data.karigarWorkFee,850);assert.equal(assigned.data.karigarPayments,undefined);
 const own=(await request('data',null,tailor)).data.orders.find(o=>o.id===order.id);
 assert.equal(own.responsibleTailor,'e5');
 const updated=(await request('data',null,owner)).data.orders.find(o=>o.id===order.id);
 assert.equal(updated.amount,saved.amount);assert.equal(updated.paid,saved.paid);assert.equal(updated.invoice.number,saved.invoice.number);
 assert.equal(updated.karigarPayments[0].paid,300);
 assert.equal((await request('order',{id:order.id,status:'Ready for trial'},tailor)).status,200);
 assert.equal((await request('order',{id:order.id,tailor:artisan.id,karigarFee:900,status:'Ready for trial'},karigar)).status,403);
 assert.equal((await request('karigar-payment',{id:order.id,amount:850,paid:850},tailor)).status,403);
 assert.equal((await request('order',{id:order.id,tailor:'e5'},manager)).status,200);
 assert.ok(!(await request('data',null,karigar)).data.orders.some(o=>o.id===order.id));
 // A new karigar needs an explicit fee; failed assignment leaves the tailor in place.
 await request('employees',{name:'Second Karigar',store:'s1',role:'Karigar',pin:'1234'},owner);
 const second=(await request('data',null,owner)).data.employees.find(e=>e.name==='Second Karigar');
 assert.equal((await request('order',{id:order.id,tailor:second.id},tailor)).status,400);
 assert.equal((await request('order',{id:order.id,tailor:second.id,karigarFee:450},tailor)).status,200);
 const payment=(await request('data',null,owner)).data.orders.find(o=>o.id===order.id).karigarPayments.find(p=>p.employee===second.id);
 assert.equal(payment.amount,450);assert.equal(payment.paid,0);
 assert.equal((await request('order',{id:order.id,tailor:artisan.id,karigarFee:850,status:'In stitching'},manager)).status,200);
 assert.ok(!(await request('data',null,tailor)).data.orders.some(o=>o.id===order.id));
});
await t.test('Craft APIs show only assigned or delegated work and karigar-only payment data',async()=>{
 const team=(await request('data',null,owner)).data.employees,artisan=team.find(e=>e.name==='Test Karigar'),second=team.find(e=>e.name==='Second Karigar');
 const karigar=await login(artisan.id),otherKarigar=await login(second.id);
 const created=await request('orders',{customer:'Delegation visibility',phone:'+918439364075',garment:'Measured kurta',store:'s1',due:'2026-12-12',fabric:'Linen',paid:0,outfitItems:[{description:'Kurta',quantity:1,rate:2000,measurements:{Chest:40},measurementUnit:'in'}]},employee);assert.equal(created.status,200);
 assert.equal((await request('order',{id:created.data.id,tailor:'e5',status:'Cutting',amount:2000},manager)).status,200);
 assert.equal((await request('order',{id:created.data.id,tailor:artisan.id,karigarFee:600},tailor)).status,200);
 assert.equal((await request('karigar-payment',{id:created.data.id,amount:600,paid:200},owner)).status,200);
 for(const cookie of [tailor,karigar]){
  const view=(await request('data',null,cookie)).data,work=view.orders.find(o=>o.id===created.data.id);assert.ok(work);
  for(const field of ['invoice','invoiceToken','amount','paid','quotationAmount','customerGstin'])assert.equal(work[field],undefined,field);
  assert.equal(work.outfitItems[0].rate,undefined);assert.equal(work.outfitItems[0].amount,undefined);assert.equal(work.outfitItems[0].measurements.Chest,40);
  assert.equal(view.invoiceSequences,undefined);assert.deepEqual(view.activity,[]);assert.deepEqual(view.attendance,[]);assert.deepEqual(view.messages,[]);
 }
 const own=(await request('data',null,karigar)).data;assert.ok(own.orders.every(o=>o.tailor===artisan.id));assert.ok(own.employees.every(e=>e.id===artisan.id));
 const ownWork=own.orders.find(o=>o.id===created.data.id);assert.equal(ownWork.karigarPayments.length,1);assert.equal(ownWork.karigarPayments[0].paid,200);
 const tailorWork=(await request('data',null,tailor)).data.orders.find(o=>o.id===created.data.id);assert.equal(tailorWork.karigarPayments,undefined);assert.equal(tailorWork.karigarWorkFee,600);
 assert.ok(!(await request('data',null,otherKarigar)).data.orders.some(o=>o.id===created.data.id));
 assert.equal((await request('order',{id:created.data.id,status:'In stitching'},otherKarigar)).status,403);
 assert.equal((await request('employees/delete',{id:'e5'},owner)).status,409);
 assert.equal((await request('order',{id:created.data.id,tailor:second.id,karigarFee:650},manager)).status,200);
 assert.ok(!(await request('data',null,tailor)).data.orders.some(o=>o.id===created.data.id));assert.ok(!(await request('data',null,karigar)).data.orders.some(o=>o.id===created.data.id));
 const reassigned=(await request('data',null,otherKarigar)).data.orders.find(o=>o.id===created.data.id);assert.equal(reassigned.karigarPayments.length,1);assert.equal(reassigned.karigarPayments[0].paid,0);assert.equal(reassigned.karigarPayments[0].amount,650);
});
await t.test('Owner-only deletion protects invoices, owner login and assigned work',async()=>{
  assert.equal((await request('employees/delete',{id:'e1'},owner)).status,409);
  assert.equal((await request('stores/delete',{id:'s1'},manager)).status,403);
  assert.equal((await request('stores/delete',{id:'s1'},owner)).status,409);
  await request('employees',{name:'Disposable user',store:'s1',role:'Sales Staff',pin:'1234'},owner);
  const member=(await request('data',null,owner)).data.employees.find(e=>e.name==='Disposable user');
  const cookie=await login(member.id);
  assert.equal((await request('employees/delete',{id:member.id},manager)).status,403);
  assert.equal((await request('employees/delete',{id:member.id},owner)).status,200);
  assert.equal((await request('data',null,cookie)).status,401);
  assert.equal((await request('login',{id:member.id,pin:'1234'})).status,401);
  assert.ok(!(await request('team')).data.some(e=>e.id===member.id));
});
await t.test('User detail editing is owner-only and protects owner role and active assignments',async()=>{
 assert.equal((await request('employees/edit',{id:'e7',name:'Edited Sales',phone:'+919876543210',role:'Sales Staff',store:'s1'},manager)).status,403);
 const updated=await request('employees/edit',{id:'e7',name:'Edited Sales',phone:'+919876543210',role:'Sales Staff',store:'s1'},owner);
 assert.equal(updated.status,200);assert.equal(updated.data.phone,'919876543210');assert.equal(updated.data.pinHash,undefined);
 assert.equal((await request('employees/edit',{id:'e1',name:'Anand',role:'Cashier',store:'s1'},owner)).data.role,'Owner');
 const assigned=(await request('data',null,owner)).data.employees.find(e=>e.name==='Test Karigar');
 assert.equal((await request('employees/edit',{id:assigned.id,name:assigned.name,role:'Sales Staff',store:'s1'},owner)).status,409);
 assert.equal((await request('employees/reset-password',{id:'e7'},manager)).status,403);
});
await t.test('Distinct user IDs coexist and deleted IDs can be reused without restoring old access',async()=>{
 const details={store:'s1',role:'Sales Staff',pin:'Password123!',phone:'+918439364075'};
 assert.equal((await request('employees',{...details,name:'Sales A',username:'Sales'},owner)).status,200);
 assert.equal((await request('employees',{...details,name:'Sales B',username:'Sales2'},owner)).status,200);
 assert.equal((await request('employees',{...details,name:'Duplicate',username:'sALES2'},owner)).status,409);
 let staff=(await request('data',null,owner)).data.employees.find(e=>e.username==='Sales2');const oldId=staff.id;
 const oldLogin=await request('login',{username:'Sales2',password:'Password123!'});assert.equal(oldLogin.status,200);
 assert.equal((await request('employees/delete',{id:oldId},owner)).status,200);
 assert.equal((await request('employees',{...details,name:'Replacement Sales',username:'Sales2',pin:'NewPassword456!'},owner)).status,200);
 staff=(await request('data',null,owner)).data.employees.find(e=>e.username==='Sales2');assert.notEqual(staff.id,oldId);
 assert.equal((await request('login',{username:'Sales2',password:'Password123!'})).status,401);
 assert.equal((await request('login',{username:'Sales2',password:'NewPassword456!'})).status,200);
 assert.equal((await request('login',{id:oldId,pin:'Password123!'})).status,401);
});
await t.test('Multi-item quotation dates and totals survive editing and final billing',async()=>{
 const body={customer:'Multi outfit client',phone:'+918439364075',fabric:'Linen',store:'s1',orderDate:'2026-11-04',trialDate:'2026-11-25',due:'2026-11-30',paid:1000,amount:1,outfitItems:[{description:'Kurta',quantity:2,rate:1500},{description:'Jacket',quantity:1,rate:2000}],measurements:{Chest:40}};
 const created=await request('orders',body,employee);assert.equal(created.status,200);assert.equal(created.data.amount,5000);assert.equal(created.data.outfitItems.length,2);assert.equal(created.data.orderDate,'2026-11-04');assert.equal(created.data.trialDate,'2026-11-25');
 const edited=await request('quotation/edit',{...body,id:created.data.id,outfitItems:[{description:'Kurta',quantity:3,rate:1500},{description:'Jacket',quantity:1,rate:2000}]},employee);assert.equal(edited.status,200);assert.equal(edited.data.amount,6500);
 const billed=await request('order',{id:created.data.id,tailor:'e5',status:'Cutting',amount:6000,paid:1000},owner);assert.equal(billed.status,200);assert.equal(billed.data.invoice.items[0].quantity,3);assert.equal(billed.data.invoice.items.length,3);assert.equal(billed.data.invoice.items.reduce((n,i)=>n+Math.round(i.amount*100),0),600000);assert.equal(billed.data.invoice.orderDate,'2026-11-04');assert.equal(billed.data.invoice.trialDate,'2026-11-25');
 assert.equal((await request('quotation/edit',{...body,id:created.data.id},employee)).status,409);
 assert.equal((await request('orders',{...body,trialDate:'2026-12-01'},employee)).status,400);
});
await t.test('Outfit-specific measurements and customer GSTIN persist through billing',async()=>{
 const body={customer:'Measured client',phone:'+918439364075',customerAddress:'Test billing address',customerGstin:'09ABCDE1234F1Z5',fabric:'Linen',store:'s1',orderDate:'2026-11-04',due:'2026-11-30',paid:0,outfitItems:[{id:'kurta',description:'Kurta',quantity:1,rate:1500,measurements:{Chest:40},measurementUnit:'in'},{id:'jacket',description:'Jacket',quantity:1,rate:2000,measurements:{Chest:105},measurementUnit:'cm'}]};
 const created=await request('orders',body,employee);assert.equal(created.status,200);assert.equal(created.data.outfitItems[0].measurements.Chest,40);assert.equal(created.data.outfitItems[1].measurementUnit,'cm');assert.equal(created.data.customerGstin,body.customerGstin);
 const changed=await request('quotation/edit',{...body,id:created.data.id,outfitItems:[{...body.outfitItems[0],description:'Long kurta'},body.outfitItems[1]]},employee);assert.equal(changed.status,200);assert.equal(changed.data.outfitItems[0].id,'kurta');assert.equal(changed.data.outfitItems[0].measurements.Chest,40);
 const billed=await request('order',{id:created.data.id,tailor:'e5',status:'Cutting',amount:3500,paid:0},owner);assert.equal(billed.status,200);assert.equal(billed.data.invoice.customer.gstin,body.customerGstin);
 const tailorView=(await request('data',null,tailor)).data.orders.find(o=>o.id===created.data.id);assert.equal(tailorView.outfitItems[1].measurements.Chest,105);
 assert.equal((await request('orders',{...body,customerGstin:'bad'},employee)).status,400);
});
await t.test('Outfit descriptions hold fabric details without a separate required fabric field',async()=>{
 const body={customer:'Description-only client',phone:'+918439364075',store:'s1',orderDate:'2026-11-23',due:'2026-12-15',paid:0,outfitItems:[{id:'description-only',description:'Linen kurta, ivory fabric, wooden buttons',quantity:1,rate:2500,measurements:{Chest:40},measurementUnit:'in'}]};
 const created=await request('orders',body,employee);assert.equal(created.status,200);assert.equal(created.data.fabric,'');
 const changed=await request('quotation/edit',{...body,id:created.data.id,outfitItems:[{...body.outfitItems[0],description:'Ivory linen kurta with wooden buttons'}]},employee);assert.equal(changed.status,200);assert.equal(changed.data.fabric,'');
 const billed=await request('order',{id:created.data.id,tailor:'e5',status:'Cutting',amount:2500,paid:0},manager);assert.equal(billed.status,200);assert.equal(billed.data.invoice.items[0].description,'Ivory linen kurta with wooden buttons');assert.equal(billed.data.invoice.items[0].detail,'');
 const legacy=await request('orders',{...body,fabric:'Previously saved fabric notes'},employee);assert.equal(legacy.status,200);
 const preserved=await request('quotation/edit',{...body,id:legacy.data.id},employee);assert.equal(preserved.status,200);assert.equal(preserved.data.fabric,'Previously saved fabric notes');
});
await t.test('Final bills support discounts before task assignment with role and payment protection',async()=>{
 const body={customer:'Five-tab billing',phone:'+918439364075',store:'s1',orderDate:'2026-11-23',due:'2026-12-15',paid:100,outfitItems:[{id:'billing-tabs',description:'Linen kurta',quantity:1,rate:1000,measurements:{Chest:40},measurementUnit:'in'}]};
 const created=await request('orders',{...body,billingBaseAmount:1,discount:{type:'amount',value:999,amount:999},responsibleTailor:'e5'},employee);assert.equal(created.status,200);assert.equal(created.data.discount,undefined);assert.equal(created.data.billingBaseAmount,undefined);assert.equal(created.data.responsibleTailor,undefined);const id=created.data.id;
 assert.equal((await request('order',{id,action:'assignTask',tailor:'e5'},manager)).status,409);
 const billing={id,action:'generateBill',baseAmount:1000,discountType:'percent',discountValue:10,paid:100};
 assert.equal((await request('order',billing,employee)).status,403);assert.equal((await request('order',billing,tailor)).status,403);assert.equal((await request('order',billing,otherManager)).status,403);
 for(const discountValue of [-1,100,101,1.234])assert.equal((await request('order',{...billing,discountValue},manager)).status,400);
 assert.equal((await request('order',{...billing,discountValue:95,paid:0},manager)).status,400);
 const unmodified=(await request('data',null,owner)).data.orders.find(o=>o.id===id);assert.equal(unmodified.invoice,null);assert.equal(unmodified.status,'Awaiting approval');assert.equal(unmodified.amount,1000);
 assert.equal((await request('order',billing,manager)).status,409);
 for(const cookie of [employee,tailor,otherManager])assert.equal((await request('order',{id,action:'approveQuotation'},cookie)).status,403);
 assert.equal((await request('order',{id,action:'approveQuotation',baseAmount:1},manager)).status,400);
 const approved=await request('order',{id,action:'approveQuotation'},manager);assert.equal(approved.status,200);assert.equal(approved.data.invoice,null);assert.equal(approved.data.status,'Awaiting approval');assert.equal(approved.data.quotationApproval.amount,1000);
 assert.ok((await request('data',null,owner)).data.orders.find(o=>o.id===id).quotationApproval);
 assert.equal((await request('order',{...billing,baseAmount:1100},manager)).status,409);
 const edited=await request('quotation/edit',{...body,id},employee);assert.equal(edited.status,200);assert.equal(edited.data.quotationApproval,null);
 assert.equal((await request('order',billing,manager)).status,409);
 assert.equal((await request('order',{id,action:'approveQuotation'},owner)).status,200);
 const generated=await request('order',billing,manager);assert.equal(generated.status,200);assert.equal(generated.data.tailor,'');assert.equal(generated.data.status,'Awaiting assignment');assert.equal(generated.data.amount,900);assert.equal(generated.data.invoice.discount.amount,100);assert.equal(generated.data.invoice.items[0].amount,1000);assert.equal(generated.data.invoice.balance,800);
 assert.equal((await request('order',billing,manager)).status,409);assert.equal((await request('order',{id,baseAmount:1000,discountType:'none',discountValue:0},owner)).status,409);
 assert.equal((await request('quotation/edit',{...body,id},employee)).status,409);
 const update=await request('order',{id,paid:200},manager);assert.equal(update.status,200);assert.equal(update.data.invoice.discount.amount,100);assert.equal(update.data.invoice.number,generated.data.invoice.number);
 const artisan=(await request('data',null,owner)).data.employees.find(e=>e.name==='Test Karigar');
 assert.equal((await request('order',{id,action:'assignTask',tailor:artisan.id},manager)).status,400);
 const assigned=await request('order',{id,action:'assignTask',tailor:artisan.id,karigarFee:250,status:'Cutting'},manager);assert.equal(assigned.status,200);assert.equal(assigned.data.status,'Cutting');assert.equal(assigned.data.invoice.total,900);assert.equal(assigned.data.invoice.discount.amount,100);assert.equal(assigned.data.invoice.number,generated.data.invoice.number);
 const second=await request('orders',{...body,paid:0},employee);assert.equal((await request('order',{id:second.data.id,action:'approveQuotation'},owner)).status,200);const fixed=await request('order',{id:second.data.id,action:'generateBill',baseAmount:1000,discountType:'amount',discountValue:125.5,paid:0},owner);assert.equal(fixed.status,200);assert.equal(fixed.data.invoice.discount.amount,125.5);assert.equal(fixed.data.invoice.total,874.5);
});
await t.test('Only the owner can revise billed quotations and the existing bill updates atomically',async()=>{
 const body={customer:'Owner revision QA',phone:'+919999999997',customerAddress:'Original address',store:'s1',orderDate:'2026-11-23',trialDate:'2026-12-10',due:'2026-12-15',paid:500,outfitItems:[{id:'owner-kurta',description:'Kurta',quantity:1,rate:6000,measurements:{Chest:40},measurementUnit:'in'},{id:'owner-jacket',description:'Jacket',quantity:1,rate:4000,measurements:{Chest:105},measurementUnit:'cm'}]};
 const created=await request('orders',body,employee);assert.equal(created.status,200);const id=created.data.id;
 assert.equal((await request('order',{id,action:'approveQuotation'},owner)).status,200);
 assert.equal((await request('order',{id,action:'generateBill',baseAmount:10000,discountType:'percent',discountValue:10,paid:500},owner)).status,200);
 const assigned=await request('order',{id,action:'assignTask',tailor:'e5',status:'Cutting'},manager);assert.equal(assigned.status,200);const before=assigned.data;
 const revision={...body,id,invoiceRevision:before.invoice.revision,customer:'Corrected owner revision customer',customerAddress:'Updated address',trialDate:'2026-12-11',due:'2026-12-20',outfitItems:[{...body.outfitItems[0],quantity:2,measurements:{Chest:41}},{...body.outfitItems[1],rate:5000}]};
 for(const cookie of [employee,manager]){assert.equal((await request('quotation/edit',revision,cookie)).status,409);assert.equal((await request('customer/edit',{id,customer:'Blocked correction',phone:body.phone},cookie)).status,409)}
 assert.equal((await request('quotation/edit',revision,tailor)).status,403);
 assert.equal((await request('quotation/edit',{...revision,invoiceRevision:before.invoice.revision-1},owner)).status,409);
 assert.equal((await request('quotation/edit',{...revision,outfitItems:[{...body.outfitItems[0],rate:500}]},owner)).status,400);
 let unchanged=(await request('data',null,owner)).data.orders.find(o=>o.id===id);assert.equal(unchanged.invoice.revision,before.invoice.revision);assert.equal(unchanged.amount,9000);assert.equal(unchanged.customer,body.customer);
 const revised=await request('quotation/edit',revision,owner);assert.equal(revised.status,200);const next=revised.data;
 assert.equal(next.quotationAmount,17000);assert.equal(next.amount,15300);assert.equal(next.paid,500);assert.equal(next.invoice.balance,14800);assert.equal(next.invoice.discount.amount,1700);assert.equal(next.invoice.discount.value,10);
 assert.equal(next.invoice.number,before.invoice.number);assert.equal(next.invoice.issuedAt,before.invoice.issuedAt);assert.equal(next.invoiceToken,before.invoiceToken);assert.equal(next.tracking,before.tracking);assert.equal(next.tailor,'e5');assert.equal(next.status,'Cutting');assert.equal(next.invoice.items[0].quantity,2);assert.equal(next.invoice.items[1].rate,5000);assert.equal(next.invoice.customer.name,revision.customer);assert.equal(next.invoice.customer.address,revision.customerAddress);assert.equal(next.invoice.trialDate,'2026-12-11');assert.equal(next.invoice.deliveryDate,'2026-12-20');assert.ok(next.invoice.revision>before.invoice.revision);
 assert.equal(next.invoiceRevisions.at(-1).invoice.total,9000);assert.equal(next.invoiceRevisions.at(-1).changedBy,'e1');
 assert.equal((await request('invoice?token='+next.invoiceToken)).data.total,15300);
 assert.equal((await request('data',null,manager)).data.orders.find(o=>o.id===id).invoiceRevisions,undefined);
 const payment=await request('order',{id,paid:600},manager);assert.equal(payment.status,200);assert.equal(payment.data.invoice.total,15300);assert.equal(payment.data.invoice.discount.amount,1700);assert.equal(payment.data.invoice.items[0].quantity,2);
 assert.equal((await request('quotation/edit',{...revision,invoiceRevision:next.invoice.revision},owner)).status,409);
});
await t.test('Each physical outfit has independent persisted public progress with scoped updates',async()=>{
 const created=await request('orders',{customer:'Multi outfit',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:0,outfitItems:[{id:'shirt',description:'Linen shirt',quantity:2,rate:1000},{id:'trouser',description:'Trousers',quantity:1,rate:1500}]},employee);
 assert.equal(created.status,200);const id=created.data.id;
 assert.equal((await request('order',{id,tailor:'e5',status:'Cutting',amount:3500,paid:0},manager)).status,200);
 const update={id,action:'outfitProgress',itemId:'shirt__piece1',status:'Ready for trial'};
 for(const cookie of [employee,otherManager])assert.equal((await request('order',update,cookie)).status,403);
 assert.equal((await request('order',{...update,itemId:'unknown'},manager)).status,400);
 const changed=await request('order',update,tailor);assert.equal(changed.status,200);assert.equal(changed.data.status,'Cutting');assert.equal(changed.data.outfitProgress.shirt__piece1.status,'Ready for trial');assert.equal(changed.data.outfitProgress.shirt__piece2.status,'Cutting');
 const tracked=(await request('public?code='+created.data.tracking)).data;assert.equal(tracked.outfits.length,3);assert.equal(tracked.outfits[0].status,'Ready for trial');assert.equal(tracked.outfits[1].status,'Cutting');assert.equal(tracked.outfits[0].rate,undefined);assert.ok(tracked.outfits[0].history.some(event=>event.status==='Ready for trial'&&Number.isFinite(Date.parse(event.at))));assert.ok(tracked.outfits[0].history.every(event=>event.by===undefined));assert.equal(tracked.outfitProgress,undefined);
 assert.equal((await request('order',{...update,status:'Delivered'},tailor)).status,403);
 assert.equal((await request('order',{...update,paid:3500},manager)).status,400);
 const all=await request('order',{id,status:'In stitching'},manager);assert.equal(all.status,200);assert.ok(Object.values(all.data.outfitProgress).every(item=>item.status==='In stitching'&&item.history.at(-1).status==='In stitching'&&Number.isFinite(Date.parse(item.history.at(-1).at))));
 const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8'));assert.equal(saved.orders.find(o=>o.id===id).outfitProgress.trouser.status,'In stitching');
})

await t.test('Outfits can be assigned to different people with isolated work, fees and payments',async()=>{
 const created=await request('orders',{customer:'Split assignments',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:0,outfitItems:[{id:'kurta',description:'Kurta',quantity:2,rate:1000},{id:'shirt',description:'Shirt',quantity:1,rate:1000}]},employee);assert.equal(created.status,200);const id=created.data.id;
 assert.equal((await request('order',{id,tailor:'e5',status:'Cutting',amount:3000,paid:0},manager)).status,200);
 const assign={id,action:'assignOutfit',itemId:'kurta__piece1',employee:'e6'};
 assert.equal((await request('order',assign,employee)).status,403);assert.equal((await request('order',assign,otherManager)).status,403);
 assert.equal((await request('order',{...assign,employee:'e8'},manager)).status,400);
 const split=await request('order',assign,manager);assert.equal(split.status,200);assert.equal(split.data.outfitAssignments.kurta__piece1.employee,'e6');
 const secondTailor=await login('e6');
 let mine=(await request('data',null,tailor)).data.orders.find(o=>o.id===id);assert.equal(mine.outfitItems.length,2);assert.ok(mine.outfitItems.every(item=>item.id!=='kurta__piece1'));assert.equal(mine.invoice,undefined);
 const others=(await request('data',null,secondTailor)).data.orders.find(o=>o.id===id);assert.deepEqual(others.outfitItems.map(item=>item.id),['kurta__piece1']);assert.equal(others.outfitItems[0].rate,undefined);
 assert.equal((await request('order',{id,action:'outfitProgress',itemId:'kurta__piece1',status:'Ready for trial'},tailor)).status,403);
 assert.equal((await request('order',{id,status:'Ready for trial'},tailor)).status,403);
 const artisan=(await request('data',null,owner)).data.employees.find(e=>e.role==='Karigar'&&e.store==='s1');assert.ok(artisan);
 const delegate={id,action:'assignOutfit',itemId:'shirt',employee:artisan.id,fee:200};
 assert.equal((await request('order',{...delegate,fee:-1},tailor)).status,400);
 assert.equal((await request('order',delegate,tailor)).status,200);
 assert.equal((await request('order',{...delegate,itemId:'kurta__piece1'},tailor)).status,403);
 assert.equal((await request('order',{...delegate,itemId:'kurta__piece2',fee:300},owner)).status,200);
 const artisanCookie=await login(artisan.id);mine=(await request('data',null,artisanCookie)).data.orders.find(o=>o.id===id);assert.equal(mine.outfitItems.length,2);assert.equal(mine.karigarPayments.length,2);assert.deepEqual(mine.karigarPayments.map(p=>p.amount).sort(),[200,300]);
 assert.equal((await request('order',{id,action:'outfitProgress',itemId:'kurta__piece1',status:'In stitching'},artisanCookie)).status,403);
 assert.equal((await request('order',{id,action:'outfitProgress',itemId:'shirt',status:'In stitching'},artisanCookie)).status,403);
 const pay={id,itemId:'shirt',employee:artisan.id,amount:200,paid:100};assert.equal((await request('karigar-payment',pay,manager)).status,403);assert.equal((await request('karigar-payment',pay,owner)).status,200);
 const saved=(await request('data',null,owner)).data.orders.find(o=>o.id===id);assert.equal(saved.karigarPayments.find(p=>p.itemId==='shirt').paid,100);assert.equal(saved.karigarPayments.find(p=>p.itemId==='kurta__piece2').paid,0);assert.equal(saved.invoice.total,3000);
 assert.equal((await request('order',{...delegate,fee:50},tailor)).status,400);
 const publicData=(await request('public?code='+created.data.tracking)).data;assert.equal(publicData.outfitAssignments,undefined);assert.ok(publicData.outfits.every(item=>item.employee===undefined&&item.fee===undefined));
 const disk=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).orders.find(o=>o.id===id);assert.equal(disk.outfitAssignments.shirt.employee,artisan.id);
})

await t.test('Existing whole-order fees allocate to outfits without changing totals or losing paid history',async()=>{
 const artisan=(await request('data',null,owner)).data.employees.find(e=>e.role==='Karigar'&&e.store==='s1');
 const created=await request('orders',{customer:'Allocate previous fee',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:0,outfitItems:[{id:'a',description:'Kurta',quantity:1,rate:1000},{id:'b',description:'Shirt',quantity:1,rate:1000}]},employee);assert.equal(created.status,200);const id=created.data.id;
 assert.equal((await request('order',{id,tailor:artisan.id,karigarFee:600,status:'Cutting',amount:2000,paid:0},owner)).status,200);
 assert.equal((await request('karigar-payment',{id,amount:600,paid:150},owner)).status,200);
 const assignment={id,action:'assignOutfit',itemId:'a',employee:'e6'};assert.equal((await request('order',assignment,owner)).status,409);
 const split={id,action:'splitWorkFee',employee:artisan.id,allocations:[{itemId:'a',amount:400,paid:100},{itemId:'b',amount:200,paid:50}]};
 assert.equal((await request('order',split,manager)).status,403);assert.equal((await request('order',{...split,allocations:[{itemId:'a',amount:400,paid:0},{itemId:'b',amount:200,paid:0}]},owner)).status,400);
 const allocated=await request('order',split,owner);assert.equal(allocated.status,200);assert.equal(allocated.data.karigarPayments.reduce((n,p)=>n+p.amount,0),600);assert.equal(allocated.data.karigarPayments.reduce((n,p)=>n+p.paid,0),150);assert.equal(allocated.data.wholeOrderWorkFeeArchive.length,1);assert.equal(allocated.data.wholeOrderWorkFeeArchive[0].amount,600);
 assert.equal((await request('order',assignment,owner)).status,200);
 const result=(await request('data',null,owner)).data.orders.find(o=>o.id===id);assert.equal(result.outfitAssignments.a.employee,'e6');assert.equal(result.karigarPayments.find(p=>p.itemId==='a').paid,100);
 const cashierResult=(await request('data',null,manager)).data.orders.find(o=>o.id===id);assert.equal(cashierResult.wholeOrderWorkFeeArchive,undefined);
})

await t.test('Per-outfit assignment works directly after billing without a whole-order assignee',async()=>{
 const created=await request('orders',{customer:'Direct split work',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:0,outfitItems:[{id:'a',description:'Kurta',quantity:1,rate:1000},{id:'b',description:'Coat',quantity:1,rate:1000}],outfitAssignments:{a:{employee:'e6'}},outfitProgress:{a:{status:'Delivered'}}},employee);assert.equal(created.status,200);assert.equal(created.data.outfitAssignments,undefined);assert.equal(created.data.outfitProgress,undefined);const id=created.data.id;
 assert.equal((await request('order',{id,action:'approveQuotation'},owner)).status,200);assert.equal((await request('order',{id,action:'generateBill',baseAmount:2000,paid:0},owner)).status,200);
 const first=await request('order',{id,action:'assignOutfit',itemId:'a',employee:'e5'},manager);assert.equal(first.status,200);assert.equal(first.data.status,'Awaiting assignment');
 const second=await request('order',{id,action:'assignOutfit',itemId:'b',employee:'e6'},manager);assert.equal(second.status,200);assert.equal(second.data.status,'Awaiting assignment');assert.equal(second.data.tailor,'');
 assert.equal((await request('order',{id,action:'outfitProgress',itemId:'a',status:'Cutting'},manager)).status,200);assert.equal((await request('order',{id,action:'outfitProgress',itemId:'b',status:'Cutting'},manager)).data.status,'Cutting');
 assert.equal((await request('order',{id,paid:100},manager)).status,200);
 assert.equal((await request('employees/delete',{id:'e6'},owner)).status,409);
})

await t.test('Outfit list saves separate or shared assignees and statuses atomically',async()=>{
 const created=await request('orders',{customer:'List assignments',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:0,outfitItems:[{id:'a',description:'Kurta',quantity:1,rate:1000},{id:'b',description:'Coat',quantity:1,rate:1000}]},employee);const id=created.data.id;assert.equal(created.status,200);
 await request('order',{id,action:'approveQuotation'},owner);await request('order',{id,action:'generateBill',baseAmount:2000,paid:0},owner);
 const batch={id,action:'saveOutfitWork',assignAll:false,rows:[{itemId:'a',employee:'e5',status:'Cutting'},{itemId:'b',employee:'e6',status:'In stitching'}]};
 assert.equal((await request('order',batch,employee)).status,403);assert.equal((await request('order',batch,otherManager)).status,403);
 assert.equal((await request('order',{...batch,rows:[batch.rows[0],{...batch.rows[1],employee:'e8'}]},manager)).status,400);
 let saved=(await request('data',null,owner)).data.orders.find(o=>o.id===id);assert.equal(saved.outfitAssignments,undefined);assert.equal(saved.status,'Awaiting assignment');
 assert.equal((await request('order',{...batch,assignAll:true},manager)).status,400);
 const separate=await request('order',batch,manager);assert.equal(separate.status,200);assert.equal(separate.data.outfitAssignments.a.employee,'e5');assert.equal(separate.data.outfitAssignments.b.employee,'e6');assert.equal(separate.data.outfitProgress.b.status,'In stitching');
 assert.equal((await request('order',batch,tailor)).status,403);
 const artisan=(await request('data',null,owner)).data.employees.find(e=>e.role==='Karigar'&&e.store==='s1');
 const all={...batch,assignAll:true,rows:[{itemId:'a',employee:artisan.id,status:'Ready for trial',fee:200},{itemId:'b',employee:artisan.id,status:'In stitching',fee:300}]};
 assert.equal((await request('order',{...all,rows:[all.rows[0],{...all.rows[1],fee:-1}]},manager)).status,400);
 saved=(await request('data',null,owner)).data.orders.find(o=>o.id===id);assert.equal(saved.outfitAssignments.a.employee,'e5');assert.equal(saved.karigarPayments.length,0);
 const shared=await request('order',all,manager);assert.equal(shared.status,200);assert.ok(Object.values(shared.data.outfitAssignments).every(task=>task.employee===artisan.id));assert.equal(shared.data.status,'In stitching');assert.equal((await request('data',null,owner)).data.orders.find(o=>o.id===id).karigarPayments.reduce((n,p)=>n+p.amount,0),500);assert.equal(shared.data.invoice.total,2000);
})

await t.test('Assignment and reassignment preserve status until an explicit progress update',async()=>{
 const created=await request('orders',{customer:'Manual status',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:0,outfitItems:[{id:'a',description:'Kurta',quantity:1,rate:1000},{id:'b',description:'Coat',quantity:1,rate:1000}]},employee);const id=created.data.id;
 await request('order',{id,action:'approveQuotation'},owner);const billed=await request('order',{id,action:'generateBill',baseAmount:2000,paid:0},owner);assert.equal(billed.data.status,'Awaiting assignment');
 const legacy=await request('order',{id,action:'assignTask',tailor:'e5'},manager);assert.equal(legacy.status,200);assert.equal(legacy.data.status,'Awaiting assignment');
 const separate=await request('order',{id,action:'assignOutfit',itemId:'a',employee:'e6'},manager);assert.equal(separate.status,200);assert.equal(separate.data.status,'Awaiting assignment');assert.ok(!(separate.data.outfitProgress?.a?.history||[]).some(event=>event.status==='Cutting'));
 const batch={id,action:'saveOutfitWork',assignAll:true,rows:[{itemId:'a',employee:'e5',status:'Awaiting assignment'},{itemId:'b',employee:'e5',status:'Awaiting assignment'}]};
 const assigned=await request('order',batch,manager);assert.equal(assigned.status,200);assert.equal(assigned.data.status,'Awaiting assignment');
 const progress=await request('order',{id,action:'outfitProgress',itemId:'a',status:'Ready for trial'},tailor);assert.equal(progress.status,200);
 const reassigned=await request('order',{id,action:'assignOutfit',itemId:'a',employee:'e6'},manager);assert.equal(reassigned.status,200);assert.equal(reassigned.data.outfitProgress.a.status,'Ready for trial');
 const customer=(await request('public?code='+created.data.tracking)).data;assert.equal(customer.outfits.find(item=>item.id==='a').status,'Ready for trial');assert.equal(customer.outfits.find(item=>item.id==='b').status,'Order received');
})

await t.test('Customer receipts update bills, deduplicate retries, prevent stale settlement and preserve payment privacy',async()=>{
 const created=await request('orders',{customer:'Receipt customer',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:100,outfitItems:[{id:'a',description:'Kurta',quantity:1,rate:1000}]},employee);const id=created.data.id;
 await request('order',{id,action:'approveQuotation'},owner);const billed=await request('order',{id,action:'generateBill',baseAmount:1000,paid:100},owner);assert.equal(billed.status,200);
 const receipt={id,mode:'partial',amount:250.5,method:'UPI',reference:'Receipt test',requestId:crypto.randomUUID(),expectedPaid:100,invoiceRevision:billed.data.invoice.revision};
 for(const cookie of [employee,tailor,otherManager])assert.equal((await request('customer-payment',receipt,cookie)).status,403);
 const partial=await request('customer-payment',receipt,manager);assert.equal(partial.status,200);assert.equal(partial.data.paid,350.5);assert.equal(partial.data.invoice.paid,350.5);assert.equal(partial.data.invoice.balance,649.5);assert.equal(partial.data.status,billed.data.status);assert.equal(partial.data.invoice.number,billed.data.invoice.number);assert.equal(partial.data.customerPayments.length,1);assert.equal(partial.data.customerPayments[0].fingerprint,undefined);
 const duplicate=await request('customer-payment',receipt,manager);assert.equal(duplicate.status,200);assert.equal(duplicate.data.paid,350.5);assert.equal(duplicate.data.customerPayments.length,1);assert.equal((await request('customer-payment',{...receipt,amount:300},manager)).status,409);
 const current={...receipt,expectedPaid:350.5,invoiceRevision:partial.data.invoice.revision};
 assert.equal((await request('customer-payment',{...current,requestId:crypto.randomUUID(),amount:650},manager)).status,400);
 const race=await Promise.all([request('customer-payment',{...current,requestId:crypto.randomUUID(),amount:100},manager),request('customer-payment',{...current,requestId:crypto.randomUUID(),amount:100},manager)]);assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);const winning=race.find(r=>r.status===200).data;
 const settled=await request('customer-payment',{...receipt,mode:'full',requestId:crypto.randomUUID(),expectedPaid:winning.paid,invoiceRevision:winning.invoice.revision},owner);assert.equal(settled.status,200);assert.equal(settled.data.paid,1000);assert.equal(settled.data.invoice.balance,0);assert.equal(settled.data.customerPayments.at(-1).amount,549.5);assert.equal(settled.data.invoice.number,billed.data.invoice.number);
 const salesOrder=(await request('data',null,employee)).data.orders.find(o=>o.id===id);assert.equal(salesOrder.customerPayments,undefined);const publicOrder=(await request('public?code='+created.data.tracking)).data;assert.equal(publicOrder.customerPayments,undefined);
 const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).orders.find(o=>o.id===id);assert.equal(saved.paid,1000);assert.equal(saved.invoice.balance,0);assert.equal(saved.customerPayments.length,3);
})

await t.test('Tailors delegate at every production step without changing status and each outfit update queues to the customer',async()=>{
 const artisan=(await request('data',null,owner)).data.employees.find(e=>e.role==='Karigar'&&e.store==='s1');
 const created=await request('orders',{customer:'Stage delegation',phone:'+919999999999',store:'s1',orderDate:'2026-11-01',due:'2026-12-20',paid:0,outfitItems:[{id:'a',description:'Kurta',quantity:1,rate:1000},{id:'b',description:'Coat',quantity:1,rate:1000}]},employee);const id=created.data.id;assert.equal(created.status,200);
 await request('order',{id,action:'approveQuotation'},owner);assert.equal((await request('order',{id,action:'generateBill',baseAmount:2000,paid:0},owner)).status,200);
 const start={id,action:'saveOutfitWork',rows:[{itemId:'a',employee:'e5',status:'Cutting'},{itemId:'b',employee:'e5',status:'Cutting'}]};assert.equal((await request('order',start,manager)).status,200);
 for(const status of ['Cutting','In stitching','Ready for trial','Ready for delivery']){
  assert.equal((await request('order',{id,action:'assignOutfit',itemId:'a',employee:'e5'},owner)).status,200);
  const before=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).messages.filter(m=>m.orderId===id&&m.event==='Order updated').length;
  const update=await request('order',{id,action:'saveOutfitWork',rows:[{itemId:'a',employee:'e5',status}]},tailor);assert.equal(update.status,200);assert.equal(update.data.status,'Cutting');
  const delegated=await request('order',{id,action:'assignOutfit',itemId:'a',employee:artisan.id,fee:250},tailor);assert.equal(delegated.status,200);assert.equal(delegated.data.outfitProgress.a.status,status);
  const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8'));const record=saved.orders.find(o=>o.id===id);assert.equal(record.outfitAssignments.a.responsibleTailor,'e5');assert.equal(record.outfitProgress.a.status,status);assert.equal(record.outfitProgress.b.status,'Cutting');
  if(status!=='Cutting'){const notifications=saved.messages.filter(m=>m.orderId===id&&m.event==='Order updated');assert.equal(notifications.length,before+1);assert.equal(notifications[0].to,'919999999999');assert.ok(notifications[0].text.includes('Kurta: '+status));assert.ok(notifications[0].text.includes(created.data.tracking))}
 }
 for(const cookie of [manager,otherManager,employee,tailor,await login(artisan.id)]){const v=(await request('data',null,cookie)).data;assert.ok(v.stores.every(s=>s.id===v.employees.find(e=>e.id===(cookie===manager?'e2':cookie===otherManager?'e3':cookie===employee?'e7':cookie===tailor?'e5':artisan.id))?.store));assert.ok(v.orders.every(o=>o.store!=='s2'||cookie===otherManager));assert.ok(v.suppliers.every(s=>s.store===(cookie===otherManager?'s2':'s1')))}
});
await t.test('Karigar receipts support part payments, full settlement and duplicate retry protection',async()=>{
 const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8'));
 const candidate=saved.orders.find(o=>o.karigarPayments?.some(p=>p.itemId&&p.amount>(p.paid||0)));
 assert.ok(candidate);const p=candidate.karigarPayments.find(p=>p.itemId&&p.amount>(p.paid||0));
 const receipt={id:candidate.id,itemId:p.itemId,employee:p.employee,requestId:'receipt-test-123456',expectedPaid:p.paid||0,paymentDelta:1};
 assert.equal((await request('karigar-payment',receipt,manager)).status,403);
 assert.equal((await request('karigar-payment',receipt,owner)).status,200);assert.equal((await request('karigar-payment',receipt,owner)).status,200);
 const changed=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).orders.find(o=>o.id===candidate.id).karigarPayments.find(row=>row.itemId===p.itemId&&row.employee===p.employee);
 assert.equal(changed.paid,(p.paid||0)+1);
 assert.equal((await request('karigar-payment',{...receipt,requestId:'receipt-stale-123456'},owner)).status,409);
 assert.equal((await request('karigar-payment',{...receipt,requestId:'receipt-full-123456',expectedPaid:changed.paid,paymentDelta:p.amount-changed.paid},owner)).status,200);
 const complete=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).orders.find(o=>o.id===candidate.id).karigarPayments.find(row=>row.itemId===p.itemId&&row.employee===p.employee);assert.equal(complete.paid,p.amount);
});
await t.test('Offer broadcasts include past customers, deduplicate and respect store access',async()=>{
 const created=await request('offers',{title:'All customer test',description:'Test only',discount:'10%'},owner);assert.equal(created.status,200);
 const offer=(await request('data',null,owner)).data.offers.find(o=>o.title==='All customer test');assert.ok(offer);
 const queued=await request('whatsapp/send',{offerId:offer.id,audience:'all'},owner);assert.equal(queued.status,200);
 const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8'));const messages=saved.messages.filter(m=>m.offerId===offer.id);assert.ok(messages.length);assert.equal(new Set(messages.map(m=>m.to)).size,messages.length);
 const again=await request('whatsapp/send',{offerId:offer.id,audience:'all'},owner);assert.equal(again.status,200);assert.equal(JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).messages.filter(m=>m.offerId===offer.id).length,messages.length);
 assert.equal((await request('whatsapp/send',{offerId:offer.id,audience:'all'},employee)).status,403);
});
await t.test('Creating an offer automatically queues the selected store or all stores once',async()=>{
 const otherCustomer=await request('orders',{customer:'Other store offer customer',phone:'+918888888888',garment:'Kurta',store:'s2',due:'2027-01-12',fabric:'Linen',amount:1000,paid:0},owner);assert.equal(otherCustomer.status,200);
 const count=id=>JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).messages.filter(m=>m.offerId===id);
 const single=await request('offers',{title:'Single store auto',description:'Test',store:'s1',requestId:'auto-offer-single-123456'},owner);
 assert.equal(single.status,200);assert.ok(single.data.queued>0);assert.ok(count(single.data.id).every(m=>m.store==='s1'));assert.equal(count(single.data.id).length,single.data.queued);
 const retry=await request('offers',{title:'Single store auto',description:'Test',store:'s1',requestId:'auto-offer-single-123456'},owner);assert.equal(retry.data.id,single.data.id);assert.equal(count(single.data.id).length,single.data.queued);
 const all=await request('offers',{title:'All stores auto',description:'Test',store:''},owner);assert.equal(all.status,200);assert.ok(count(all.data.id).some(m=>m.store==='s2'));assert.equal(new Set(count(all.data.id).map(m=>m.to)).size,count(all.data.id).length);
 assert.equal((await request('offers',{title:'Bad scope',description:'Test',store:'s2'},manager)).status,403);
 const local=await request('offers',{title:'Cashier auto',description:'Test'},manager);assert.equal(local.status,200);assert.ok(count(local.data.id).every(m=>m.store==='s1'));
 assert.equal((await request('offers',{title:'Unknown store',description:'Test',store:'missing'},owner)).status,400);
});
await t.test('Offer deletion checks store access, removes the public offer and cancels unsent messages',async()=>{
 const created=await request('offers',{title:'Delete campaign',description:'Test',store:'s1'},owner);assert.equal(created.status,200);
 const offer=(await request('data',null,owner)).data.offers.find(o=>o.id===created.data.id);assert.ok(Number.isFinite(Date.parse(offer.created)));
 assert.equal((await request('offers/delete',{id:offer.id},employee)).status,403);
 assert.equal((await request('offers/delete',{id:offer.id},otherManager)).status,403);
 const global=await request('offers',{title:'Global campaign',description:'Test'},owner);
 assert.equal((await request('offers/delete',{id:global.data.id},manager)).status,403);
 assert.equal((await request('offers/delete',{id:offer.id},manager)).status,200);
 assert.equal((await request('offer?id='+offer.id)).status,404);
 assert.ok(!(await request('data',null,owner)).data.offers.some(o=>o.id===offer.id));
 const messages=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).messages.filter(m=>m.offerId===offer.id);assert.ok(messages.length);assert.ok(messages.every(m=>m.state==='cancelled'));
 assert.equal((await request('whatsapp/retry',{id:messages[0].id},owner)).status,409);
 assert.equal((await request('offers/delete',{id:offer.id},owner)).status,404);
 assert.equal((await request('offers/delete',{id:global.data.id},owner)).status,200);
});
await t.test('Design upload links can be resent and accept several images together',async()=>{
 const created=await request('orders',{customer:'Multi reference',phone:'+919999999999',garment:'Coat',store:'s1',due:'2027-01-20',amount:1000,paid:0},owner);assert.equal(created.status,200);
 const quote=created.data;assert.equal((await request('reference/resend',{id:quote.id},employee)).status,403);assert.equal((await request('reference/resend',{id:quote.id},otherManager)).status,403);
 assert.equal((await request('reference/resend',{id:quote.id},owner)).status,200);
 const updated=(await request('data',null,owner)).data.orders.find(o=>o.id===quote.id);assert.notEqual(updated.uploadToken,quote.uploadToken);assert.ok(Date.parse(updated.uploadExpiresAt)>Date.now());
 assert.equal((await request('reference?token='+quote.uploadToken)).status,404);
 const images=['data:image/png;base64,aGVsbG8=','data:image/jpeg;base64,aGVsbG8='];const uploaded=await request('reference',{token:updated.uploadToken,images,suggestion:'Both references'});assert.equal(uploaded.status,200);assert.equal(uploaded.data.count,2);
});
await t.test('Customer receipts and bulk work settlements feed cashbook and private staff ledgers',async()=>{
 const created=await request('orders',{customer:'Integrated payments',phone:'+919999999999',store:'s1',due:'2027-01-20',paid:100,outfitItems:[{id:'coat',description:'Coat',quantity:1,rate:600,measurementCategory:'shirts',measurements:{Shoulders:18,'Half Front':20},measurementUnit:'in'},{id:'pants',description:'Pants',quantity:1,rate:400,measurementCategory:'pants',measurements:{Thai:22,'Half U':14},measurementUnit:'in'}]},owner);assert.equal(created.status,200);const id=created.data.id;
 assert.equal(created.data.outfitItems[0].measurementCategory,'shirts');assert.equal(created.data.outfitItems[1].measurementUnit,'in');
 await request('order',{id,action:'approveQuotation'},owner);const billed=await request('order',{id,action:'generateBill',baseAmount:1000,paid:100},owner);assert.equal(billed.status,200);
 const pay={id,mode:'partial',amount:200,method:'Current Account',requestId:'cashbook-customer-12345',expectedPaid:100,invoiceRevision:billed.data.invoice.revision||0};
 const part=await request('customer-payment',pay,manager);assert.equal(part.status,200);assert.equal((await request('customer-payment',pay,manager)).status,200);
 const full=await request('customer-payment',{...pay,mode:'full',method:'CC',requestId:'cashbook-fullpaid-12345',expectedPaid:300,invoiceRevision:part.data.invoice.revision||0},manager);assert.equal(full.status,200);assert.equal(full.data.paid,1000);
 const ownerData=(await request('data',null,owner)).data;const incoming=ownerData.expenses.filter(r=>r.orderId===id&&r.direction==='in');assert.equal(incoming.reduce((n,r)=>n+r.amount,0),1000);assert.equal(new Set(incoming.map(r=>r.id)).size,incoming.length);
 const events=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8')).messages.filter(m=>m.orderId===id);assert.ok(events.some(m=>m.event==='Bill finalised'));assert.ok(events.filter(m=>m.event==='Invoice updated').length>=2);
 const worker=ownerData.employees.find(e=>e.role==='Karigar'&&e.store==='s1');
 for(const [itemId,fee] of [['coat',150],['pants',250]])assert.equal((await request('order',{id,action:'assignOutfit',itemId,employee:worker.id,fee},owner)).status,200);
 const artisan=await login(worker.id);assert.equal((await request('order',{id,action:'saveOutfitWork',rows:[{itemId:'coat',employee:worker.id,status:'Ready for delivery'}]},artisan)).status,403);
 const bulk={requestId:'integrated-bulk-test-123',method:'Cash',rows:[{id,employee:worker.id,itemId:'coat',expectedAmount:150,expectedPaid:0},{id,employee:worker.id,itemId:'pants',expectedAmount:250,expectedPaid:0}]};
 assert.equal((await request('karigar-payment/bulk',bulk,manager)).status,403);assert.equal((await request('karigar-payment/bulk',bulk,owner)).status,200);assert.equal((await request('karigar-payment/bulk',bulk,owner)).status,200);
 const after=(await request('data',null,owner)).data;assert.equal(after.expenses.filter(r=>r.orderId===id&&r.direction==='out').reduce((n,r)=>n+r.amount,0),400);
 const mine=(await request('data',null,artisan)).data;assert.ok(mine.staffLedger.length);assert.ok(mine.staffLedger.every(r=>r.employee===worker.id));assert.equal(mine.expenses.length,0);
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date()),wages={employee:'e7',type:'due',date,amount:500,note:'Test wages',requestId:'wages-due-test-123456'};
 assert.equal((await request('employee-ledger',wages,manager)).status,403);assert.equal((await request('employee-ledger',wages,owner)).status,200);
 const wagePayment={...wages,type:'payment',amount:200,method:'Cash',requestId:'wages-paid-test-123456'};assert.equal((await request('employee-ledger',wagePayment,owner)).status,200);assert.equal((await request('employee-ledger',wagePayment,owner)).status,200);
 const own=(await request('data',null,employee)).data;assert.ok(own.staffLedger.every(r=>r.employee==='e7'));assert.equal(own.staffLedger.filter(r=>r.type==='payment').reduce((n,r)=>n+r.amount,0),200);
 for(const person of ['e7',worker.id]){const advance={employee:person,type:'payment',kind:'advance',date,amount:75,method:'CC',note:'Advance taken',requestId:'staff-advance-api-1234-'+person};assert.equal((await request('employee-ledger',advance,manager)).status,403);assert.equal((await request('employee-ledger',advance,owner)).status,200);assert.equal((await request('employee-ledger',advance,owner)).status,200);const current=(await request('data',null,owner)).data;assert.equal(current.expenses.filter(r=>r.employee===person&&r.title.startsWith('Advance')).reduce((n,r)=>n+r.amount,0),75);assert.equal(current.staffLedger.filter(r=>r.employee===person&&r.kind==='advance').length,1);}
 assert.deepEqual((await request('expenses',null,manager)).data,(await request('data',null,manager)).data.expenses);
 const delivered=await request('order',{id,status:'Delivered'},owner);assert.equal(delivered.status,200);assert.equal(delivered.data.lifecycleStatus,'Closed');assert.equal(delivered.data.status,'Delivered');
});
await t.test('Extra payment received during bill generation keeps the original advance method separate',async()=>{
 const created=await request('orders',{customer:'Bill receipt methods',phone:'+919999999999',garment:'Shirt',store:'s1',due:'2027-01-20',amount:1000,paid:100,initialPaymentMethod:'CC'},owner);assert.equal(created.status,200);const id=created.data.id;
 await request('order',{id,action:'approveQuotation'},owner);const result=await request('order',{id,action:'generateBill',baseAmount:1000,paid:300,paymentMethod:'Current Account'},owner);assert.equal(result.status,200);
 const rows=(await request('data',null,owner)).data.expenses.filter(r=>r.orderId===id&&r.direction==='in');assert.equal(rows.length,2);assert.equal(rows.find(r=>r.amount===100).method,'CC');assert.equal(rows.find(r=>r.amount===200).method,'Current Account');
});
await t.test('Attendance salary setup, calculation, posting and dated part-payment details work through the API',async()=>{
 const created=await request('employees',{username:'payroll-worker',name:'Payroll worker',role:'Tailor',store:'s1',pin:'1234',monthlySalary:31000,salaryEffectiveFrom:'2026-01-01'},owner);assert.equal(created.status,200);
 const person=(await request('data',null,owner)).data.employees.find(e=>e.username==='payroll-worker');assert.equal(person.monthlySalary,31000);const workerCookie=await login(person.id);
 assert.equal((await request('data',null,manager)).data.employees.find(e=>e.id===person.id).monthlySalary,undefined);
 assert.equal((await request('data',null,workerCookie)).data.employees.find(e=>e.id===person.id).monthlySalary,31000);
 const path='payroll?employee='+person.id+'&period=2026-01';assert.equal((await request(path,null,manager)).status,403);const incomplete=await request(path,null,owner);assert.equal(incomplete.status,200);assert.equal(incomplete.data.calculation.canPost,false);
 for(let day=1;day<=31;day++)assert.equal((await request('attendance',{store:'s1',date:'2026-01-'+String(day).padStart(2,'0'),entries:{[person.id]:day===1?'Absent':day===2?'Half day':day===3?'Weekly off':'Present'}},owner)).status,200);
 const preview=await request(path,null,owner);assert.equal(preview.status,200);assert.equal(preview.data.calculation.amount,29500);assert.equal(preview.data.calculation.canPost,true);
 const post={employee:person.id,period:'2026-01',requestId:'api-payroll-post-123456',fingerprint:preview.data.fingerprint};assert.equal((await request('payroll',post,manager)).status,403);const posted=await request('payroll',post,owner);assert.equal(posted.status,200);assert.equal((await request('payroll',post,owner)).data.duplicate,true);
 assert.equal((await request(path,null,workerCookie)).data.posted.voucherNo,posted.data.entry.voucherNo);
 const pay={employee:person.id,type:'payment',against:posted.data.entry.id,amount:5000,method:'Current Account',date:'2026-02-01',note:'Part January salary',requestId:'api-payroll-pay-123456'};assert.equal((await request('employee-ledger',pay,owner)).status,200);assert.equal((await request('employee-ledger',pay,owner)).status,200);
 const ledger=(await request('data',null,workerCookie)).data.staffLedger;assert.equal(ledger.filter(r=>r.type==='due').length,1);assert.equal(ledger.filter(r=>r.type==='payment').length,1);assert.equal(ledger.find(r=>r.type==='payment').date,'2026-02-01');
 const oldEdit={id:person.id,name:person.name,role:person.role,store:person.store,monthlySalary:32000,salaryEffectiveFrom:'2026-01-01'};assert.equal((await request('employees/edit',oldEdit,owner)).status,409);assert.equal((await request('employees/edit',{...oldEdit,salaryEffectiveFrom:'2026-02-01'},owner)).status,200);assert.equal((await request(path,null,owner)).data.posted.calculation.amount,29500);
});
await t.test('Employee profile details are admin-managed while mandatory temporary password setup remains available',async()=>{
 const created=await request('employees',{username:'managed-user',name:'Managed user',role:'Sales Staff',store:'s1',phone:'+919999999999',pin:'1234'},owner);assert.equal(created.status,200);
 const member=(await request('data',null,owner)).data.employees.find(e=>e.username==='managed-user'),cookie=await login(member.id);
 assert.equal((await request('account/update',{username:'self-change',currentPassword:'1234'},cookie)).status,403);
 assert.equal((await request('profile/phone',{phone:'+919999999998',currentPassword:'1234'},cookie)).status,403);
 assert.equal((await request('password/change',{currentPassword:'1234',newPassword:'SelfPassword123!'},cookie)).status,403);
 assert.equal((await request('password/reset',{username:'managed-user',phone:'+919999999999'})).status,403);
 const edit={id:member.id,name:member.name,role:member.role,store:member.store,username:'managed-renamed',phone:'+919999999998'};
 assert.equal((await request('employees/edit',edit,manager)).status,403);
 const duplicate=(await request('data',null,owner)).data.employees.find(e=>e.id!==member.id&&e.username?.length>=3);assert.equal((await request('employees/edit',{...edit,username:duplicate.username},owner)).status,409);
 const unchanged=(await request('data',null,owner)).data.employees.find(e=>e.id===member.id);assert.equal(unchanged.username,'managed-user');assert.equal(unchanged.phone,'919999999999');
 assert.equal((await request('employees/edit',edit,owner)).status,200);
 assert.equal((await request('data',null,cookie)).status,401);
 assert.equal((await request('login',{username:'managed-user',pin:'1234'})).status,401);
 const updated=await request('login',{username:'MANAGED-RENAMED',pin:'1234'});assert.equal(updated.status,200);assert.equal(updated.data.phone,'919999999998');
});
await t.test('Disk data contains persisted order with hashed PINs',async()=>{const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8'));assert.equal(saved.orders.find(o=>o.id===order.id).status,'In stitching');assert.ok(saved.employees.every(e=>e.pinHash&&!e.pin))})
}finally{processHandle.kill();await new Promise(r=>processHandle.once('exit',r));if(path.dirname(directory)===os.tmpdir()&&path.basename(directory).startsWith('atelier-test-'))fs.rmSync(directory,{recursive:true,force:true})}})

