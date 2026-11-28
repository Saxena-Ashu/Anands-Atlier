import test from 'node:test';
import assert from 'node:assert/strict';
import {createPasswordReset} from '../server/password-reset.mjs';
test('Reset sends a random temporary password before changing credentials and throttles repeat requests',async()=>{
 let time=0,sent,saved;const account={id:'staff'};
 const reset=createPasswordReset({findAccount:(id,phone)=>id==='staff'&&phone==='registered'?account:null,sendPassword:async(a,password)=>{sent=password;assert.equal(a,account);assert.equal(saved,undefined)},savePassword:(a,password,expires)=>{saved={password,expires}},now:()=>time});
 const unknown=await reset({id:'missing',phone:'registered',ip:'one'});assert.equal(unknown.ok,true);assert.equal(sent,undefined);
 await reset({id:'staff',phone:'registered',ip:'one'});
 assert.ok(sent.length>=16);assert.equal(saved.password,sent);assert.equal(Date.parse(saved.expires),900000);
 await assert.rejects(reset({id:'staff',phone:'registered',ip:'one'}),/one minute/);
 time=61000;await reset({id:'staff',phone:'registered',ip:'one'}).catch(()=>{});
});
test('Failed WhatsApp delivery leaves the existing password untouched',async()=>{
 let changed=false;const reset=createPasswordReset({findAccount:()=>({id:'staff'}),sendPassword:async()=>{throw Error('WhatsApp offline')},savePassword:()=>{changed=true}});
 await assert.rejects(reset({id:'staff',phone:'registered',ip:'two'}),/offline/);assert.equal(changed,false);
});

test('A known user ID with the wrong phone neither sends a password nor changes credentials',async()=>{
 let sent=0,changed=0;
 const reset=createPasswordReset({findAccount:(id,phone)=>id==='known'&&phone==='registered'?{id:'known',phone:'registered'}:null,sendPassword:async()=>{sent++},savePassword:()=>{changed++}});
 const result=await reset({id:'known',phone:'wrong-number',ip:'mismatch-test'});
 assert.equal(result.ok,true);assert.equal(sent,0);assert.equal(changed,0);
});
