import test from 'node:test';
import assert from 'node:assert/strict';
import { createGatewayWhatsApp } from '../server/whatsapp/gateway.mjs';

function harness(handler) {
  const stores = [{id:'s1',whatsapp:{gatewaySessionId:'remote-1'}}];
  const original = globalThis.fetch;
  const calls=[];
  globalThis.fetch=async (url,options)=>{
    calls.push([new URL(url).pathname,options.method]);
    const result=await handler(new URL(url).pathname,options);
    if(new URL(url).pathname==='/sessions' && (!result?.status||result.status===200) && result?.body && !Array.isArray(result.body)) result.body=[{id:'remote-1',...result.body}];
    return new Response(result?.status===204?null:JSON.stringify(result?.body??{}),{status:result?.status??200,headers:result?.headers});
  };
  const gateway=createGatewayWhatsApp({getStores:()=>stores,persist:()=>{},onChange:()=>{},onReady:()=>{},requestSpacing:0,getCredentials:async()=>({url:'http://gateway.test',key:'test'})});
  return {gateway,stores,calls,close:()=>{gateway.stopAll();globalThis.fetch=original}};
}

test('Disconnect waits for an active status check and forgets the remote session',async()=>{
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  const h=harness(async(route,options)=>{
    if(options.method==='GET'){await gate;return {body:{status:'ready',phone:'919999999999'}}}
    return {status:options.method==='DELETE'?204:200};
  });
  try {
    h.gateway.restore();
    const stop=h.gateway.stop('s1');
    release();
    const result=await stop;
    assert.equal(result.state,'disconnected');
    assert.equal(result.enabled,false);
    assert.equal(h.stores[0].whatsapp,undefined);
    assert.ok(h.calls.some(c=>c[1]==='POST'));assert.ok(h.calls.some(c=>c[1]==='DELETE'));
    assert.ok(!h.calls.some(c=>c[0]==='/sessions/remote-1'&&c[1]==='GET'));
  }finally{h.close()}
});

test('A failed logout is surfaced and retains the session for retry',async()=>{
  const h=harness(async()=>({status:503,body:{message:'Gateway unavailable'}}));
  try {
    await assert.rejects(h.gateway.stop('s1'),/Gateway unavailable/);
    assert.equal(h.gateway.snapshot('s1').state,'error');
    assert.equal(h.stores[0].whatsapp.gatewaySessionId,'remote-1');
  }finally{h.close()}
});

test('An already deleted remote session can still be forgotten locally',async()=>{
  const h=harness(async()=>({status:404,body:{message:'Not found'}}));
  try {assert.equal((await h.gateway.stop('s1')).enabled,false)}finally{h.close()}
});

test('Connect restarts a saved QR session whose engine is no longer loaded',async()=>{
  let started=false;
  const h=harness(async(route)=>{
    if(route.endsWith('/start')){started=true;return {body:{}}}
    if(route.endsWith('/qr'))return {body:{qrCode:'data:image/png;base64,test'}};
    return {body:{status:'qr_ready',engineLoaded:started}};
  });
  try {const result=await h.gateway.start('s1');assert.equal(started,true);assert.equal(result.state,'qr');assert.ok(result.qr)}finally{h.close()}
});

test('An hourly rate limit fails promptly instead of holding requests open for an hour',async()=>{
  const h=harness(async()=>({status:429,headers:{'retry-after':'3600'},body:{message:'Throttled'}}));
  try {
    const started=Date.now();
    await assert.rejects(h.gateway.start('s1'),/60 minute/);
    await assert.rejects(h.gateway.start('s1'),/60 minute/);
    assert.ok(Date.now()-started<500);
    assert.equal(h.calls.length,1);
  }finally{h.close()}
});

test('One WhatsApp session can serve multiple stores and unlinking one preserves the others',async()=>{
 const h=harness(async()=>({body:{id:'remote-1',status:'ready',phone:'919999999999',engineLoaded:true}}));
 try{
  h.stores.push({id:'s2'});await h.gateway.start('s1');
  await h.gateway.link('s2','s1');assert.equal(h.stores[1].whatsapp.gatewaySessionId,'remote-1');assert.equal(h.gateway.state('s2'),'connected');
  await h.gateway.start('s2');assert.equal(h.gateway.state('s2'),'connected');
  const before=h.calls.length;await h.gateway.stop('s1');assert.equal(h.calls.length,before);assert.equal(h.stores[0].whatsapp,undefined);assert.equal(h.gateway.state('s2'),'connected');
  await h.gateway.stop('s2');assert.ok(h.calls.some(([route,method])=>route.endsWith('/logout')&&method==='POST'));assert.equal(h.stores[1].whatsapp,undefined);
 }finally{h.close()}
});
