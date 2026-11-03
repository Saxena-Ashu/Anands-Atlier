import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStoreWhatsApp } from '../server/whatsapp/sessions.mjs';
class FakeWorker extends EventEmitter{
  connected=true;
  sent=[];
  send(payload,callback){this.sent.push(payload);callback?.();if(payload.type==='stop'){queueMicrotask(()=>this.kill())}if(payload.type==='send'){queueMicrotask(()=>this.emit('message',{type:'send-result',id:payload.id,messageId:'submitted-'+payload.id}))}}
  kill(){if(this.connected){this.connected=false;this.emit('exit',0)}}
}
test('OpenWA store sessions isolate QR and sends, restore the same directory, and forget one store',async()=>{
  const stores=[{id:'s1'},{id:'s2'}],root=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-openwa-'));
  const workers=[];const spawnWorker=(sessionId,directory)=>{const worker=new FakeWorker();workers.push({sessionId,directory,worker});return worker};
  const config={getStores:()=>stores,persist:()=>{},root,spawnWorker};
  let manager=createStoreWhatsApp(config);
  try{
    manager.start('s1');manager.start('s2');manager.start('s1');assert.equal(workers.length,2);assert.notEqual(workers[0].directory,workers[1].directory);
    workers[0].worker.emit('message',{type:'qr',image:'data:image/png;base64,test'});
    assert.equal(manager.snapshot('s1').qr,undefined);assert.equal(manager.snapshot('s1',true).qr,'data:image/png;base64,test');assert.equal(manager.snapshot('s2',true).qr,undefined);
    workers[0].worker.emit('message',{type:'ready',number:'919111111111'});workers[1].worker.emit('message',{type:'ready',number:'919222222222'});
    assert.equal(manager.snapshot('s1',true).qr,undefined);
    assert.equal(await manager.send('s2','m1','919333333333','Test'), 'submitted-m1');
    assert.ok(!workers[0].worker.sent.some(p=>p.type==='send'));assert.equal(workers[1].worker.sent[0].to,'919333333333');
    await manager.stopAll();assert.ok(stores.every(s=>s.whatsapp.enabled));
    manager=createStoreWhatsApp(config);manager.restore();assert.equal(workers[2].directory,workers[0].directory);assert.equal(workers[3].sessionId,workers[1].sessionId);
    workers[2].worker.emit('message',{type:'ready',number:'919111111111'});
    await manager.stop('s1',{forget:true});assert.equal(stores[0].whatsapp.enabled,false);assert.equal(fs.existsSync(workers[0].directory),false);assert.ok(stores[1].whatsapp.enabled);assert.equal(manager.snapshot('s1').state,'disconnected');
  }finally{await manager.stopAll();if(path.dirname(root)===os.tmpdir()&&path.basename(root).startsWith('atelier-openwa-'))fs.rmSync(root,{recursive:true,force:true})}
});
