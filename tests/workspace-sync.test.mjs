import test from 'node:test';
import assert from 'node:assert/strict';
import {syncWorkspace} from '../src/lib/workspace-sync.js';

function setup(load=async()=>({revision:2})){
 const tasks=new Map(),data=[],connections=[];let id=0,closes=0,reads=0;
 const source={close:()=>closes++};
 const stop=syncWorkspace({load:()=>{reads++;return load()},onData:d=>data.push(d),onConnection:c=>connections.push(c),createSource:()=>source,schedule:(fn,delay)=>{tasks.set(++id,{fn,delay});return id},cancel:key=>tasks.delete(key)});
 const tick=async()=>{const [key,task]=tasks.entries().next().value;tasks.delete(key);await task.fn();await new Promise(resolve=>setImmediate(resolve))};
 return {tasks,data,connections,source,stop,tick,get closes(){return closes},get reads(){return reads}};
}
test('Stream resets switch once to polling, recover updates, and stop on logout',async()=>{
 const h=setup();h.source.onmessage({data:'{"revision":1}'});assert.equal(h.tasks.size,0);
 h.source.onerror();h.source.onerror();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.closes,1);assert.equal(h.reads,1);assert.deepEqual(h.data,[{revision:1},{revision:2}]);
 assert.equal([...h.tasks.values()][0].delay,5000);await h.tick();assert.equal(h.reads,2);
 h.stop();assert.equal(h.tasks.size,0);h.source.onmessage({data:'{"revision":3}'});assert.equal(h.data.length,3);
});
test('A stream that never delivers data falls back and failed polls retry',async()=>{
 let failure=true;const h=setup(async()=>{if(failure)throw Error('unavailable');return {ok:true}});
 assert.equal([...h.tasks.values()][0].delay,10000);await h.tick();assert.equal(h.connections.at(-1),false);
 failure=false;await h.tick();assert.equal(h.connections.at(-1),true);assert.deepEqual(h.data,[{ok:true}]);h.stop();
});
test('Logout ignores a pending poll response and does not restart polling',async()=>{
 let resolve;const h=setup(()=>new Promise(done=>{resolve=done}));h.source.onerror();h.stop();resolve({private:true});
 await new Promise(done=>setImmediate(done));assert.deepEqual(h.data,[]);assert.equal(h.tasks.size,0);
});
