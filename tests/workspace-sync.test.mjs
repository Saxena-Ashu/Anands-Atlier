import test from 'node:test';
import assert from 'node:assert/strict';
import {syncWorkspace} from '../src/lib/workspace-sync.js';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function setup(load=async()=>({revision:2})){
 const tasks=new Map(),data=[],connections=[];let id=0,closes=0,reads=0;
 const source={close:()=>closes++};
 const stop=syncWorkspace({load:()=>{reads++;return load()},onData:d=>data.push(d),onConnection:c=>connections.push(c),createSource:()=>source,schedule:(fn,delay)=>{tasks.set(++id,{fn,delay});return id},cancel:key=>tasks.delete(key)});
 const tick=async()=>{const [key,task]=tasks.entries().next().value;tasks.delete(key);await task.fn();await flush()};
 return {tasks,data,connections,source,stop,tick,get closes(){return closes},get reads(){return reads}};
}
test('Immediate reads and periodic reads recover a stream that stays buffered without reporting an error',async()=>{
 const h=setup();await flush();assert.equal(h.reads,1);assert.deepEqual(h.data,[{revision:2}]);
 h.source.onmessage({data:'{"revision":3}'});assert.equal(h.data.at(-1).revision,3);
 assert.equal([...h.tasks.values()][0].delay,3000);await h.tick();assert.equal(h.reads,2);h.stop();assert.equal(h.tasks.size,0);
});
test('Stream resets close the stream once and failed reads recover without refreshing',async()=>{
 let failure=true;const h=setup(async()=>{if(failure)throw Error('unavailable');return {ok:true}});await flush();
 assert.equal(h.connections.at(-1),false);failure=false;h.source.onerror();h.source.onerror();await flush();
 assert.equal(h.closes,1);assert.equal(h.connections.at(-1),true);assert.deepEqual(h.data,[{ok:true}]);h.stop();assert.equal(h.tasks.size,0);
});
test('A stale read cannot overwrite a newer stream event, and logout ignores pending reads',async()=>{
 let resolve;const h=setup(()=>new Promise(done=>{resolve=done}));h.source.onmessage({data:'{"revision":3}'});resolve({revision:2});await flush();assert.deepEqual(h.data,[{revision:3}]);
 const pending=h.tick();h.stop();resolve({private:true});await pending;assert.equal(h.tasks.size,0);assert.equal(h.data.length,1);
});
