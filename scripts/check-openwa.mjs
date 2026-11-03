import {createStoreWhatsApp} from '../server/whatsapp/sessions.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-openwa-smoke-'));
const stores=[{id:'smoke'}];
let complete;
const status=new Promise(resolve=>{complete=resolve});
const manager=createStoreWhatsApp({getStores:()=>stores,persist:()=>{},root,onChange(){const state=manager.snapshot('smoke',true);if(state.state==='qr'||state.state==='error')complete(state)}});
const deadline=setTimeout(()=>complete({state:'timeout'}),45000);
try{manager.start('smoke');const result=await status;console.log(JSON.stringify({state:result.state,qrRendered:!!result.qr?.startsWith('data:image/png;base64,'),message:result.message||''}));if(result.state!=='qr')process.exitCode=1}finally{clearTimeout(deadline);await manager.stop('smoke',{forget:true});if(path.dirname(root)===os.tmpdir()&&path.basename(root).startsWith('atelier-openwa-smoke-'))fs.rmSync(root,{recursive:true,force:true})}
