import fs from 'node:fs';
import path from 'node:path';
import {hashPin} from './auth.mjs';
import {connectMongoStorage} from './mongo-storage.mjs';

// JSON is an explicit development/test option. Production never silently falls
// back to Render's temporary filesystem if Atlas is unavailable.
const storageType=process.env.STORAGE_DRIVER||'mongodb';
if(!['mongodb','json'].includes(storageType))throw Error('STORAGE_DRIVER must be mongodb or json');
if(storageType==='json'&&process.env.NODE_ENV==='production')throw Error('Production requires MongoDB storage');
const dir=path.resolve(process.env.DATA_DIR||'data'),file=path.join(dir,'atelier.json');
const storage=storageType==='mongodb'?await connectMongoStorage(process.env.MONGODB_URI,process.env.MONGODB_DB||'anands_atelier'):null;
export const db=storage?storage.state:fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};
for(const key of ['stores','employees','orders','offers','activity','messages','attendance','expenses','purchases','suppliers','employeeLedger'])db[key]??=[];
// Bootstrap the requested login only on an empty installation. Never reset an
// existing password, recreate a renamed account, or import local business data.
if(!db.employees.length)db.employees.push({id:'developer',name:'Developer',username:'Developer',role:'Developer',store:'all',pinHash:hashPin(process.env.DEVELOPER_PASSWORD||'Dev@123')});
for(const employee of db.employees){
 employee.username||=employee.id;
 if(employee.role==='Manager')employee.role='Cashier';
 if(employee.role==='Employee')employee.role='Sales Staff';
 if(!employee.pinHash&&employee.pin)employee.pinHash=hashPin(employee.pin);
 delete employee.pin;
}

let pending=Promise.resolve(),failure;
export function storageError(){return failure}
export function save(){
 if(!storage){fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(db,null,2));fs.renameSync(file+'.tmp',file);return Promise.resolve()}
 const snapshot=structuredClone(db);
 pending=pending.then(()=>storage.write(snapshot)).catch(()=>{
   failure=Object.assign(Error('Database save failed. Restart the backend after checking MongoDB connectivity and that only one backend instance is running.'),{status:503});
   throw failure;
 });
 // Background saves surface errors through health and flushStorage.
 pending.catch(()=>{});
 return pending;
}
export const flushStorage=()=>pending;
export const databaseInfo=()=>({type:storage?'MongoDB Atlas':'JSON file',bytes:Buffer.byteLength(JSON.stringify(db))});
export const databaseBackups=storage?.backups;
export async function closeStorage(){try{await pending}finally{await storage?.close()}}
await save();
