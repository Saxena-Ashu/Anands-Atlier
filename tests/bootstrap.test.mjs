import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
test('Fresh workspace, store lifecycle, offers and offline recovery',async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-bootstrap-test-'));
 fs.writeFileSync(path.join(directory,'atelier.json'),JSON.stringify({employees:[{id:'e1',username:'Admin',name:'Admin',role:'Owner',store:'all',pin:'admin123'}],stores:[],orders:[],offers:[],activity:[],messages:[],attendance:[]}));
 const child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,STORAGE_DRIVER:'json',NODE_ENV:'test',PORT:'3110',DATA_DIR:directory,PUBLIC_APP_URL:''},stdio:['ignore','pipe','pipe']});
 const ready=new Promise((resolve,reject)=>{child.stdout.on('data',d=>{if(d.toString().includes('http://'))resolve()});child.on('error',reject);child.stderr.on('data',d=>reject(Error(d.toString())))});
 let cookie;
 const call=async(endpoint,body,auth=cookie)=>{const r=await fetch('http://127.0.0.1:3110/api/'+endpoint,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(auth?{Cookie:auth}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}};
 try{
  await ready;cookie=(await call('login',{id:'e1',pin:process.env.OWNER_PIN||'admin123'},'')).cookie;
  await t.test('Only the owner exists on a fresh installation',async()=>{const {data}=await call('data');assert.equal(data.employees.length,1);assert.equal(data.employees[0].role,'Owner');assert.equal(data.stores.length,0);assert.equal(data.orders.length,0)});
  await t.test('Vite login reaches authentication while foreign browser origins are rejected',async()=>{
   for(const [origin,status] of [['http://localhost:5173',401],['http://127.0.0.1:5173',401],['https://untrusted.example',403]]){
    const response=await fetch('http://127.0.0.1:3110/api/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({username:'missing-test-user',password:'invalid'})});assert.equal(response.status,status);
   }
  });
  let store;
  await t.test('Create and edit a store with bank and UPI configuration',async()=>{
   const details={name:'QA Store',address:'Test address',phone:'+919999999998',gstTreatment:'unregistered',upiId:'qa@bank',accountName:'QA Account',accountNumber:'0000000000',bankName:'QA Bank',ifsc:'TEST0000000',branch:'QA'};
   assert.equal((await call('stores',details)).status,200);store=(await call('data')).data.stores[0];
   assert.equal(store.accountNumber,'0000000000');assert.equal((await call('stores',{...details,id:store.id,name:'QA Store Updated'})).status,200);
   store=(await call('data')).data.stores[0];assert.equal(store.name,'QA Store Updated');assert.equal(store.upiId,'qa@bank');
  });
  let staff;
  await t.test('Staff self-reset is blocked and admin reset safely fails while WhatsApp is offline',async()=>{
   assert.equal((await call('employees',{name:'QA Staff',store:store.id,role:'Sales Staff',pin:'Password123!',phone:'+919999999997'})).status,200);
   staff=(await call('data')).data.employees.find(e=>e.name==='QA Staff');
   assert.equal((await call('password/reset',{username:staff.username,phone:'+919999999996'},'')).status,403);
   assert.equal((await call('password/reset',{username:'not-the-user',id:staff.id,phone:'+919999999997'},'')).status,200);
   assert.equal((await call('password/reset',{username:staff.username,phone:'+919999999997'},'')).status,403);
   assert.equal((await call('employees/reset-password',{id:staff.id})).status,503);
   assert.equal((await call('login',{id:staff.id,pin:'Password123!'},'')).status,200);
  });
  await t.test('Offers can be saved and read through their public preview',async()=>{
   assert.equal((await call('offers',{title:'QA offer',description:'QA offer details',discount:'10%'})).status,200);
   const offer=(await call('data')).data.offers[0];const preview=await call('offer?id='+offer.id,null,'');assert.equal(preview.status,200);assert.equal(preview.data.title,'QA offer');
  });
  await t.test('Deletion protects staffed stores and removes an empty store after user deletion',async()=>{
   assert.equal((await call('stores/delete',{id:store.id})).status,409);
   assert.equal((await call('employees/delete',{id:staff.id})).status,200);
   assert.equal((await call('stores/delete',{id:store.id})).status,200);
   assert.equal((await call('data')).data.stores.length,0);
  });
 }finally{child.kill();if(child.exitCode===null)await new Promise(resolve=>child.once('exit',resolve));if(path.dirname(directory)===os.tmpdir()&&path.basename(directory).startsWith('atelier-bootstrap-test-'))fs.rmSync(directory,{recursive:true,force:true})}
});
