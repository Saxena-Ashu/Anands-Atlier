import { seed } from './fixture-data.mjs';
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-test-'))
fs.writeFileSync(path.join(directory,'atelier.json'),JSON.stringify(seed));
const port=3109,base=`http://127.0.0.1:${port}/api/`
const processHandle=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:String(port),DATA_DIR:directory,PUBLIC_APP_URL:''},stdio:['ignore','pipe','pipe']})
const ready=new Promise((resolve,reject)=>{processHandle.stdout.on('data',chunk=>{if(chunk.toString().includes('http://'))resolve()});processHandle.on('error',reject);processHandle.stderr.on('data',d=>reject(Error(d.toString())))})
async function request(endpoint,body,cookie){const r=await fetch(base+endpoint,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
async function login(id){return (await request('login',{id,pin:'1234'})).cookie}
await test('Complete tailoring workflow, live stream, persistence and access boundaries',async t=>{await ready;try{
await t.test('Unauthenticated users cannot read private records',async()=>{assert.equal((await request('data')).status,401)})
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
});
let order
await t.test('Employee creates a measurement quotation',async()=>{const r=await request('orders',{customer:'Workflow Test',phone:'+919999999999',garment:'Test linen kurta',store:'s1',due:'2026-11-12',fabric:'Customer supplied linen',amount:5000,paid:1000,measurements:{Chest:40,Waist:34}},employee);assert.equal(r.status,200);order=r.data;assert.equal(order.status,'Awaiting approval');assert.equal(order.tracking.length,16);assert.equal(order.invoice,null);assert.equal(order.quotationAmount,5000)})
await t.test('Employee cannot assign; another store manager cannot read or update it',async()=>{assert.equal((await request('order',{id:order.id,status:'Cutting',tailor:'e5'},employee)).status,403);assert.equal((await request('order',{id:order.id,status:'Cutting',tailor:'e5'},otherManager)).status,403)})
const controller=new AbortController();const eventResponse=await fetch(base+'events',{headers:{Cookie:owner},signal:controller.signal});const reader=eventResponse.body.getReader();await reader.read()
await t.test('Manager approves final price and assigns a tailor; SSE publishes it',async()=>{const r=await request('order',{id:order.id,status:'Cutting',tailor:'e5',amount:5500,paid:1000},manager);assert.equal(r.status,200);assert.equal(r.data.amount,5500);assert.equal(r.data.invoice.total,5500);assert.equal(r.data.invoice.quotationAmount,5000);assert.ok(r.data.invoice.number.startsWith('AA/'));assert.ok(r.data.invoiceToken);order=r.data;const {value}=await reader.read();assert.ok(new TextDecoder().decode(value).includes(order.id));assert.ok(new TextDecoder().decode(value).includes('Cutting'))})
controller.abort()
await t.test('Assigned tailor updates work; customers see no personal details',async()=>{assert.equal((await request('order',{id:order.id,status:'In stitching'},tailor)).status,200);const r=await request('public?code='+order.tracking);assert.equal(r.status,200);assert.equal(r.data.status,'In stitching');assert.equal(r.data.customer,undefined);assert.equal(r.data.phone,undefined);assert.equal(r.data.amount,undefined)})
await t.test('Token upload, invalid tracking, store limit and payment validation',async()=>{assert.equal((await request('reference',{token:order.uploadToken,image:'data:image/png;base64,iVBORw0KGgo='})).status,200);assert.equal((await request('public?code=invalid')).status,404);assert.equal((await request('stores',{name:'Fourth store'},owner)).status,400);assert.equal((await request('order',{id:order.id,paid:99999},manager)).status,400)})
await t.test('Owner can edit store details; rejected payments do not partially change an order',async()=>{assert.equal((await request('stores',{id:'s1',name:'Banjara Hills Atelier',address:'Hyderabad'},owner)).status,200);assert.equal((await request('stores',{id:'s1',name:'Forbidden'},employee)).status,403);assert.equal((await request('order',{id:order.id,status:'Delivered',paid:99999},manager)).status,400);const publicOrder=await request('public?code='+order.tracking);assert.equal(publicOrder.data.status,'In stitching');const records=(await request('data',null,owner)).data;assert.ok(records.messages.filter(m=>m.orderId===order.id).every(m=>['waiting_connection','waiting_public_url'].includes(m.state)))});
await t.test('Customer suggestions attach to the order, and invoice link returns the final price',async()=>{let response=await request('reference',{token:order.uploadToken,suggestion:'Boat neckline and three-quarter sleeves please.'});assert.equal(response.status,200);const record=(await request('data',null,manager)).data.orders.find(o=>o.id===order.id);assert.equal(record.referenceSubmissions.at(-1).suggestion,'Boat neckline and three-quarter sleeves please.');const bill=await request('invoice?token='+order.invoiceToken);assert.equal(bill.status,200);assert.equal(bill.data.total,5500);assert.equal(bill.data.balance,4500);assert.equal(bill.data.items[0].quantity,1);assert.equal((await request('invoice?token='+order.uploadToken)).status,404);const previous=record.invoice.number;const updated=await request('order',{id:order.id,paid:2000},manager);assert.equal(updated.data.invoice.number,previous);assert.equal(updated.data.invoice.balance,3500);assert.equal(updated.data.quotationAmount,5000)});
await t.test('Manual reminders report a disconnected store immediately',async()=>{assert.equal((await request('whatsapp/send',{orderId:order.id,kind:'reminder'},otherManager)).status,403);assert.equal((await request('whatsapp/send',{orderId:order.id,kind:'reminder'},employee)).status,403);const message=await request('whatsapp/send',{orderId:order.id,kind:'reminder'},manager);assert.equal(message.status,409);assert.match(message.data.error,/Connect this store/);const view=(await request('data',null,manager)).data.messages.find(m=>m.event==='Payment reminder'&&m.orderId===order.id);assert.equal(view.store,'s1');assert.equal(view.to,undefined);assert.equal(view.text,undefined)});
await t.test('Disk data contains persisted order with hashed PINs',async()=>{const saved=JSON.parse(fs.readFileSync(path.join(directory,'atelier.json'),'utf8'));assert.equal(saved.orders.find(o=>o.id===order.id).status,'In stitching');assert.ok(saved.employees.every(e=>e.pinHash&&!e.pin))})
}finally{processHandle.kill();await new Promise(r=>processHandle.once('exit',r));if(path.dirname(directory)===os.tmpdir()&&path.basename(directory).startsWith('atelier-test-'))fs.rmSync(directory,{recursive:true,force:true})}})

