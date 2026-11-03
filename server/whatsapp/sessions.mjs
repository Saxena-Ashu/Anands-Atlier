import fs from 'node:fs';
import path from 'node:path';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const workerFile=fileURLToPath(new URL('./worker.mjs',import.meta.url));
const defaultFork=(sessionId,directory)=>{
  const env={...process.env};
  const portable=path.resolve('data/openwa-runtime/zstd/zstd-v1.5.7-win64');
  if(process.platform==='win32'&&fs.existsSync(path.join(portable,'zstd.exe'))){const key=Object.keys(env).find(k=>k.toLowerCase()==='path')||'Path';env[key]=portable+path.delimiter+(env[key]||'')}
  if(process.platform==='win32'&&!env.OPENWA_CHROME_PATH){const chrome=path.join(env.ProgramFiles||'C:/Program Files','Google','Chrome','Application','chrome.exe');if(fs.existsSync(chrome))env.OPENWA_CHROME_PATH=chrome}
  return fork(workerFile,[sessionId,directory],{env,execArgv:[],windowsHide:true,stdio:['ignore','ignore','ignore','ipc']});
};
export function createStoreWhatsApp({getStores,persist,onChange=()=>{},onReady=()=>{},root=path.resolve(process.env.DATA_DIR||'data','openwa'),spawnWorker=defaultFork,reconnectMs=15000}){
  const sessions=new Map();
  const find=id=>getStores().find(store=>store.id===id);
  const directory=id=>{
    if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid store identifier');
    const target=path.resolve(root,id);if(!target.startsWith(path.resolve(root)+path.sep))throw Error('Invalid store session directory');return target;
  };
  const state=id=>sessions.get(id)?.state||(find(id)?.whatsapp?.enabled?'reconnecting':'disconnected');
  const snapshot=(id,includeQr=false)=>{
    const session=sessions.get(id),settings=find(id)?.whatsapp;
    return {store:id,state:state(id),enabled:!!settings?.enabled,number:settings?.number||'',connectedAt:settings?.connectedAt||null,message:session?.message||'',...(includeQr&&session?.state==='qr'?{qr:session.qr}: {})};
  };
  const publish=()=>onChange();
  function failPending(session){for(const {reject,timer} of session.pending.values()){clearTimeout(timer);reject(Object.assign(Error('Connection ended before WhatsApp confirmed the message'),{uncertain:true}))}session.pending.clear()}
  function start(id){
    const store=find(id);if(!store)throw Error('Store not found');
    const previous=sessions.get(id);if(previous?.worker)return snapshot(id,true);
    if(previous?.timer)clearTimeout(previous.timer);
    store.whatsapp={...store.whatsapp,enabled:true};persist();
    const folder=directory(id);fs.mkdirSync(folder,{recursive:true});
    const session={state:'starting',message:'',qr:null,pending:new Map(),worker:null,timer:null,stopping:false};
    sessions.set(id,session);publish();
    const worker=spawnWorker('atelier-'+id,folder);session.worker=worker;
    worker.on('message',message=>{
      if(sessions.get(id)!==session||session.stopping)return;
      if(message.type==='send-result'){
        const pending=session.pending.get(message.id);if(!pending)return;clearTimeout(pending.timer);session.pending.delete(message.id);
        if(message.messageId)pending.resolve(message.messageId);else pending.reject(Object.assign(Error(message.error||'Message could not be confirmed'),{uncertain:!message.notSent}));return;
      }
      if(message.type==='qr'){session.state='qr';session.qr=message.image;session.message='';publish();return}
      if(message.type==='ready'){
        if(message.number&&getStores().some(s=>s.id!==id&&s.whatsapp?.enabled&&s.whatsapp.number===message.number)){
          store.whatsapp.enabled=false;session.state='error';session.message='This WhatsApp number is already linked to another store.';worker.send({type:'stop'});persist();publish();return;
        }
        store.whatsapp={enabled:true,number:message.number,connectedAt:new Date().toISOString()};persist();session.state='connected';session.qr=null;session.message='';publish();onReady(id);return;
      }
      if(message.type==='state'){
        session.state=message.state;session.qr=null;session.message=message.message||'';
        if(message.state==='unpaired'){session.message='WhatsApp unlinked this device. Scan a new QR code to connect again.';worker.send({type:'stop'})}
        publish();if(message.state==='connected')onReady(id);
      }
    });
    worker.on('error',()=>{session.state='error';session.message='The OpenWA worker could not start.';publish()});
    worker.on('exit',()=>{
      session.worker=null;session.qr=null;failPending(session);
      if(session.stopping||sessions.get(id)!==session)return;
      if(!store.whatsapp?.enabled){publish();return}
      if(session.state==='qr'||session.state==='starting'||session.state==='error'){
        session.state='error';session.message||='Pairing stopped. Select Connect WhatsApp to try again.';publish();return;
      }
      session.state='reconnecting';publish();session.timer=setTimeout(()=>start(id),reconnectMs);session.timer.unref?.();
    });
    return snapshot(id,true);
  }
  async function stop(id,{forget=false}={}){
    const store=find(id),session=sessions.get(id);
    if(forget&&store){store.whatsapp={enabled:false};persist()}
    if(session){session.stopping=true;session.state='disconnected';if(session.timer)clearTimeout(session.timer);failPending(session);if(session.worker){const worker=session.worker;await new Promise(resolve=>{const done=()=>{clearTimeout(timer);resolve()};const timer=setTimeout(()=>{worker.kill();resolve()},4000);worker.once('exit',done);if(worker.connected)worker.send({type:'stop'});else worker.kill()})}sessions.delete(id)}
    if(forget)fs.rmSync(directory(id),{recursive:true,force:true});
    publish();return snapshot(id,true);
  }
  function send(id,messageId,to,text){
    const session=sessions.get(id);if(session?.state!=='connected'||session.stopping||!session.worker?.connected)return Promise.reject(Object.assign(Error('Connect the store’s WhatsApp first'),{uncertain:false}));
    return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{session.pending.delete(messageId);reject(Object.assign(Error('OpenWA did not confirm the send'),{uncertain:true}))},45000);timer.unref?.();session.pending.set(messageId,{resolve,reject,timer});session.worker.send({type:'send',id:messageId,to,text},error=>{if(!error)return;clearTimeout(timer);session.pending.delete(messageId);reject(Object.assign(Error('WhatsApp connection interrupted'),{uncertain:true}))})});
  }
  return {start,stop,send,snapshot,state,restore(){for(const store of getStores())if(store.whatsapp?.enabled)start(store.id)},async stopAll(){await Promise.all([...sessions.keys()].map(id=>stop(id)))}};
}

