import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {registeredPhoneNumber} from '../shared/phone.mjs';
export function createDeveloperRoutes({db,save,broadcast,clean,verifyPin,hashPin,revokeAccountSessions,databaseInfo,databaseBackups}){
 const dir=path.resolve(process.env.DATA_DIR||'data'),backups=path.join(dir,'backups'),auditFile=path.join(dir,'developer-audit.json');
 const reject=(message,status=403)=>{throw Object.assign(Error(message),{status})};
 function audit(user,action){if(databaseBackups){db.developerAudit??=[];db.developerAudit.unshift({at:new Date().toISOString(),user:user.id,action});db.developerAudit=db.developerAudit.slice(0,500);save();return}const entries=fs.existsSync(auditFile)?JSON.parse(fs.readFileSync(auditFile,'utf8')):[];entries.unshift({at:new Date().toISOString(),user:user.id,action});fs.writeFileSync(auditFile,JSON.stringify(entries.slice(0,500),null,2))}
 async function list(){if(databaseBackups)return databaseBackups.list();return fs.existsSync(backups)?fs.readdirSync(backups).filter(n=>/^backup-[a-zA-Z0-9-]+\.json$/.test(n)).map(id=>({id,bytes:fs.statSync(path.join(backups,id)).size,created:fs.statSync(path.join(backups,id)).mtime.toISOString()})).sort((a,b)=>b.created.localeCompare(a.created)):[]}
 return async({req,url,body,user,send})=>{
  if(url.pathname==='/api/master-admins'){
   if(!['Owner','Developer'].includes(user.role))reject('Admin access required');
   if(req.method==='GET'){send(200,db.employees.filter(e=>e.role==='Owner'&&!e.deletedAt).map(clean));return true}
   if(req.method!=='POST')reject('Method not allowed',405);
   if(user.role!=='Developer')reject('Only the developer can create master admins');
   const username=String(body.username||'').trim(),password=body.password,name=String(body.name||'').trim();
   if(!/^[a-zA-Z0-9._-]{3,50}$/.test(username)||!name||typeof password!=='string'||password.length<8||password.length>128)reject('Enter a name, unique user ID and password of 8–128 characters',400);
   if(db.employees.some(e=>!e.deletedAt&&e.username?.toLowerCase()===username.toLowerCase()))reject('User ID is already in use',409);
   const phone=registeredPhoneNumber(body.phone);
   if(!phone)reject('Enter a valid registered WhatsApp number with country code',400);
   const admin={id:crypto.randomUUID(),name,username,phone,role:'Owner',store:'all',pinHash:hashPin(password)};db.employees.push(admin);broadcast();send(200,clean(admin));return true;
  }
  if(!url.pathname.startsWith('/api/developer/'))return false;
  if(user.role!=='Developer')reject('Developer access required');
  if(url.pathname==='/api/developer/database'&&req.method==='GET'){
   const redact=value=>Array.isArray(value)?value.map(redact):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,item])=>[key,/^(pin|pinHash|password|passwordHash|temporaryPassword|apiKey|secret)$/i.test(key)?'[hidden]':redact(item)])):value;
   const collections=Object.entries(db).map(([name,value])=>({name,count:Array.isArray(value)?value.length:value&&typeof value==='object'?Object.keys(value).length:1}));
   const collection=url.searchParams.get('collection');
   if(!collection){send(200,{collections});return true}
   if(!Object.hasOwn(db,collection))reject('Collection not found',404);
   const source=db[collection],all=Array.isArray(source)?source:Object.entries(source||{}).map(([key,value])=>({key,value}));
   const query=(url.searchParams.get('search')||'').trim().toLowerCase();
   const matches=all.map(redact).filter(row=>!query||JSON.stringify(row).toLowerCase().includes(query));
   const limit=25,pages=Math.max(1,Math.ceil(matches.length/limit)),requested=Number(url.searchParams.get('page')||1),page=Math.min(pages,Math.max(1,Number.isFinite(requested)?Math.floor(requested):1));
   send(200,{collections,collection,total:all.length,matched:matches.length,page,pages,records:matches.slice((page-1)*limit,page*limit)});return true;
  }
  if(url.pathname==='/api/developer/stats'&&req.method==='GET'){
   const database=databaseInfo?databaseInfo():{type:'JSON file',bytes:fs.statSync(path.join(dir,'atelier.json')).size};
   send(200,{database,uptime:Math.round(process.uptime()),node:process.version,memory:process.memoryUsage(),counts:{expenses:(db.expenses||[]).filter(r=>!r.deletedAt).length,supplierBills:(db.purchases||[]).filter(r=>!r.deletedAt).length,stores:db.stores.length,users:db.employees.filter(e=>!e.deletedAt&&e.role!=='Developer').length,masterAdmins:db.employees.filter(e=>!e.deletedAt&&e.role==='Owner').length,orders:db.orders.length,pendingQuotations:db.orders.filter(o=>!o.invoice).length,invoices:db.orders.filter(o=>o.invoice).length,customers:new Set(db.orders.map(o=>o.store+':'+o.phone)).size,attendance:(db.attendance||[]).length,offers:db.offers.length,messages:(db.messages||[]).length,failedMessages:(db.messages||[]).filter(m=>m.state==='failed').length},finance:{invoiced:db.orders.filter(o=>o.invoice).reduce((n,o)=>n+o.amount,0),paid:db.orders.filter(o=>o.invoice).reduce((n,o)=>n+o.paid,0)},backups:await list(),masterAdmins:db.employees.filter(e=>e.role==='Owner'&&!e.deletedAt).map(clean),audit:databaseBackups?(db.developerAudit||[]):fs.existsSync(auditFile)?JSON.parse(fs.readFileSync(auditFile,'utf8')):[]});return true;
  }
  if(url.pathname==='/api/developer/backup'&&req.method==='POST'){
   const id='backup-'+Date.now()+'-'+crypto.randomBytes(4).toString('hex')+'.json';await save();if(databaseBackups)await databaseBackups.create(id,db);else{fs.mkdirSync(backups,{recursive:true});fs.writeFileSync(path.join(backups,id),JSON.stringify(db,null,2),{mode:0o600})}audit(user,'Created database backup '+id);send(200,{ok:true,id});return true;
  }
  if(url.pathname==='/api/developer/backup/download'&&req.method==='GET'){
   const id=url.searchParams.get('id');if(!(await list()).some(b=>b.id===id))reject('Backup not found',404);
   // The route remains authenticated, including direct downloads.
   send(200,{filename:id,database:databaseBackups?await databaseBackups.read(id):JSON.parse(fs.readFileSync(path.join(backups,id),'utf8'))});return true;
  }
  if(url.pathname==='/api/developer/backup/delete'&&req.method==='POST'){
   if(!verifyPin(body.currentPassword,user.pinHash))reject('Current password is incorrect',400);
   if(!(await list()).some(b=>b.id===body.id)||body.confirm!==body.id)reject('Confirm the exact backup filename',400);
   if(databaseBackups)await databaseBackups.delete(body.id);else fs.unlinkSync(path.join(backups,body.id));audit(user,'Deleted database backup '+body.id);send(200,{ok:true});return true;
  }
  if(url.pathname==='/api/developer/erase'&&req.method==='POST'){
   if(!verifyPin(body.currentPassword,user.pinHash)||body.confirm!=='ERASE BUSINESS DATA')reject('Enter your password and the exact confirmation phrase',400);
   for(const e of db.employees)if(!['Owner','Developer'].includes(e.role))revokeAccountSessions(e.id);
   db.employees=db.employees.filter(e=>['Owner','Developer'].includes(e.role)&&!e.deletedAt);for(const key of ['stores','orders','offers','activity','messages','attendance','expenses','purchases','suppliers','employeeLedger'])db[key]=[];db.invoiceSequences={};broadcast();audit(user,'Erased business records; admin and developer accounts retained');send(200,{ok:true});return true;
  }
  reject('Not found',404);
 };
}
