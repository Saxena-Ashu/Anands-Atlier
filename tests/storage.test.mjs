import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {connectMongoStorage,workspaceDocuments,workspaceChanges,mongoConnectionError} from '../server/mongo-storage.mjs';

function fakeMongo(){
 let records=new Map();
 const collection=name=>{
   if(!records.has(name))records.set(name,new Map());
   const table=()=>records.get(name);
   const matches=(row,filter)=>row&&Object.entries(filter).every(([key,value])=>row[key]===value);
   return {
     async updateOne(filter,change,options={}){let row=table().get(filter._id);if(!matches(row,filter)){if(!row&&options.upsert){row={...filter,...change.$setOnInsert};table().set(row._id,row);return {modifiedCount:1}}return {modifiedCount:0}}Object.assign(row,change.$set);for(const [key,value] of Object.entries(change.$inc||{}))row[key]=(row[key]||0)+value;return {modifiedCount:1}},
     async findOne(filter){return structuredClone([...table().values()].find(row=>matches(row,filter)))},
     find(){return {sort(){return this},async toArray(){return structuredClone([...table().values()].sort((a,b)=>(a.position||0)-(b.position||0)))}}},
     async bulkWrite(operations){for(const operation of operations){if(operation.replaceOne){const row=operation.replaceOne.replacement;table().set(row._id,structuredClone(row))}else table().delete(operation.deleteOne.filter._id)}}
   };
 };
 const database={collection};
 return {db:()=>database,connect:async()=>{},close:async()=>{},startSession:()=>({async withTransaction(callback){const before=structuredClone(records);try{return await callback()}catch(error){records=before;throw error}},endSession:async()=>{}})};
}

test('Mongo persistence atomically reloads changes, deletes, ordering and rejects competing writers',async()=>{
 const client=fakeMongo(),first=await connectMongoStorage('mongodb://test','test',{client});
 const stale=await connectMongoStorage('mongodb://test','test',{client});
 await first.write({employees:[{id:'developer',pinHash:'hash'}],orders:[{id:'a',amount:100},{id:'b',amount:200}],activity:[{text:'Created'}],invoiceSequences:{'2026':2}});
 await assert.rejects(stale.write({employees:[]}),/another server/);
 let loaded=await connectMongoStorage('mongodb://test','test',{client});
 assert.equal(loaded.state.orders[0].amount,100);
 await loaded.write({...loaded.state,orders:[{id:'b',amount:250}],activity:[{text:'Paid'},{text:'Created'}]});
 loaded=await connectMongoStorage('mongodb://test','test',{client});
 assert.deepEqual(loaded.state.orders,[{id:'b',amount:250}]);
 assert.deepEqual(loaded.state.activity,[{text:'Paid'},{text:'Created'}]);
 assert.deepEqual(loaded.state.invoiceSequences,{'2026':2});
 assert.deepEqual(workspaceChanges(workspaceDocuments(loaded.state),workspaceDocuments(loaded.state)),[]);
 await assert.rejects(first.write({employees:[]}),/another server/);
 assert.deepEqual((await connectMongoStorage('mongodb://test','test',{client})).state,loaded.state);
});

test('Mongo configuration never accepts a placeholder password',async()=>{
 await assert.rejects(connectMongoStorage(),/MONGODB_URI/);
 await assert.rejects(connectMongoStorage('mongodb+srv://user:<db_password>@example.test/'),/MONGODB_URI/);
 assert.throws(()=>workspaceDocuments({orders:[{id:'duplicate'},{id:'duplicate'}]}),/Duplicate/);
});

test('Fresh startup creates only Developer, preserves changed credentials, and never auto-generates invoices',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-storage-test-'));
 const run=()=>spawnSync(process.execPath,['--input-type=module','-e',"import {db} from './server/database.mjs';import {verifyPin} from './server/auth.mjs';console.log(JSON.stringify({users:db.employees.map(e=>({username:e.username,role:e.role,defaultPassword:verifyPin('Dev@123',e.pinHash)})),orders:db.orders,stores:db.stores}));"],{encoding:'utf8',env:{...process.env,NODE_ENV:'test',STORAGE_DRIVER:'json',DATA_DIR:directory,DEVELOPER_PASSWORD:''}});
 try{
   const created=run();assert.equal(created.status,0,created.stderr);
   const first=JSON.parse(created.stdout);assert.deepEqual(first.users,[{username:'Developer',role:'Developer',defaultPassword:true}]);assert.deepEqual(first.stores,[]);assert.deepEqual(first.orders,[]);
   const file=path.join(directory,'atelier.json'),state=JSON.parse(fs.readFileSync(file,'utf8'));
   state.employees[0].username='RenamedDeveloper';state.orders.push({id:'legacy',status:'Cutting',store:'missing-store',amount:100});fs.writeFileSync(file,JSON.stringify(state));
   const restarted=run();assert.equal(restarted.status,0,restarted.stderr);const second=JSON.parse(restarted.stdout);assert.equal(second.users.length,1);assert.equal(second.users[0].username,'RenamedDeveloper');assert.equal(second.orders[0].invoice,undefined);
 }finally{fs.rmSync(directory,{recursive:true,force:true})}
});

test('Mongo startup diagnostics distinguish configuration failures without leaking secrets',async()=>{
 const secret='mongodb+srv://private-user:private-password@cluster.test/';
 for(const [cause,category] of [
  [{code:18,message:'bad auth '+secret},'AUTHENTICATION_FAILED'],
  [{code:13,message:'not authorized '+secret},'DATABASE_PERMISSION_DENIED'],
  [{name:'MongoParseError',message:secret},'INVALID_URI'],
  [{code:'ENOTFOUND',message:secret},'DNS_LOOKUP_FAILED'],
  [{code:'CERT_HAS_EXPIRED',message:secret},'TLS_CONNECTION_FAILED'],
  [{name:'MongoServerSelectionError',message:secret},'NETWORK_UNREACHABLE'],
  [{message:secret},'CONNECTION_FAILED']
 ]){const error=mongoConnectionError(cause);assert.equal(error.code,category);assert.ok(error.message.includes(category));assert.ok(!error.message.includes('private-user'));assert.ok(!error.message.includes('private-password'));assert.equal(error.cause,undefined)}
 const nested={name:'MongoServerSelectionError',reason:{servers:new Map([['host',{error:{cause:{code:'ENOTFOUND'}}}]])}};
 assert.equal(mongoConnectionError(nested).code,'DNS_LOOKUP_FAILED');
 let closed=false;
 await assert.rejects(connectMongoStorage('mongodb://test','test',{client:{connect:async()=>{throw {code:18,message:secret}},close:async()=>{closed=true}}}),{code:'AUTHENTICATION_FAILED'});
 assert.equal(closed,true);
 await assert.rejects(connectMongoStorage('not-a-uri'),{code:'INVALID_URI'});
});
