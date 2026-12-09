import {salarySettings,payrollPreview,postSalary} from './payroll.mjs';
import {isOrderClosed} from '../shared/outfit-progress.mjs';
import {cashbookRows,staffLedgerRows} from '../shared/staff-ledger.mjs';
import {addStaffLedgerEntry} from './staff-ledger.mjs';
import {settleKarigarBatch} from './karigar-settlement.mjs';
import {offerRecipients} from './offer-audience.mjs';
import {allowedRequestOrigin} from './request-origin.mjs';
import {receiveCustomerPayment} from './customer-payments.mjs';
import {assignmentFor,seesOutfit,hasAssignedWork,assignOutfit,splitWorkFee,saveOutfitWork} from './outfit-assignment.mjs';
import {outfitProgress,updateOutfitProgress,setAllOutfitProgress,productionStages,customerStatus,customerHistory,customerOutfits} from '../shared/outfit-progress.mjs';
import {calculateBill} from '../shared/billing.mjs';
import {createFinanceRoutes} from './finance.mjs';
import {validateQuotationDetails} from '../shared/quotation.mjs';
import {registeredPhoneNumber} from '../shared/phone.mjs';
import {createDeveloperRoutes} from './developer.mjs';
import {validateMeasurements} from '../shared/measurements.mjs';
import {createPasswordReset} from './password-reset.mjs';
import QRCode from 'qrcode';
import { whatsappNumber } from './whatsapp/number.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import {db,save,flushStorage,storageError,closeStorage,databaseInfo,databaseBackups} from './database.mjs';
import { createInvoice } from './invoices.mjs';
import { hashPin, verifyPin } from './auth.mjs';
import { queueNotification, queueOffer, flushNotifications, sendNotificationNow, whatsapp, onWhatsAppChange, recoverQueue, publicAppUrl } from './notifications.mjs';
const financeRoutes=createFinanceRoutes({db,broadcast});
const sessions = new Map(),
  streams = new Set();
const clean = e => {
  const {
    pin,
    pinHash,
    ...rest
  } = e;
  return rest;
};
const employeeView=(employee,user)=>{const account=clean(employee);if(user.role==='Owner'||user.id===employee.id)return account;const {monthlySalary,salaryBasis,salaryEffectiveFrom,salaryRevision,salaryHistory,...publicAccount}=account;return publicAccount};
const canSeeOrder = (u,o) => (u.role==='Owner'||o.store===u.store) &&
  (u.role!=='Sales Staff'||o.createdBy===u.id) &&
  (!['Tailor','Karigar'].includes(u.role)||hasAssignedWork(u,o));
const quotationFingerprint=o=>crypto.createHash('sha256').update(JSON.stringify([o.customer,o.phone,o.customerAddress,o.customerGstin,o.outfitItems,o.measurements,o.measurementUnit,o.orderDate,o.trialDate,o.due,o.fabric,o.notes,o.amount,o.paid])).digest('hex');
const visibleOrder = (u,o) => {
  const {karigarPayments,invoiceRevisions,wholeOrderWorkFeeArchive,customerPayments,...record}=o;
  if(['Tailor','Karigar'].includes(u.role)){
    const fields=['id','customer','phone','garment','store','status','tailor','responsibleTailor','created','orderDate','trialDate','due','fabric','notes','measurements','measurementUnit','references','referenceSubmissions','uploadToken','tracking','history','outfitProgress'];
    const work=Object.fromEntries(fields.filter(key=>o[key]!==undefined).map(key=>[key,o[key]]));
    work.outfitItems=(o.outfitItems||[]).map(({id,description,quantity,measurements,measurementUnit})=>({id,description,quantity,measurements,measurementUnit}));
    if(o.outfitAssignments){
      const pieces=outfitProgress(o).filter(item=>seesOutfit(u,o,item.id));
      work.outfitItems=pieces.map(item=>{const source=(o.outfitItems||[]).find(row=>row.id===item.id||item.id.startsWith(row.id+'__piece'));return {id:item.id,description:item.description,quantity:1,measurements:source?.measurements||{},measurementUnit:source?.measurementUnit||o.measurementUnit}});
      work.garment=pieces.map(item=>item.description).join(', ');
      work.outfitAssignments=Object.fromEntries(pieces.map(item=>[item.id,assignmentFor(o,item.id)]));
      work.outfitProgress=Object.fromEntries(pieces.map(item=>[item.id,{status:item.status,history:item.history}]));
      work.history=pieces.flatMap(item=>item.history).sort((a,b)=>a.at.localeCompare(b.at));
      work.status=productionStages[Math.min(...pieces.map(item=>productionStages.indexOf(item.status)))];
      work.tailor=pieces.some(item=>assignmentFor(o,item.id).employee===u.id)?u.id:assignmentFor(o,pieces[0]?.id).employee;
      work.responsibleTailor=pieces.some(item=>assignmentFor(o,item.id).responsibleTailor===u.id)?u.id:null;
    }

    delete work.uploadToken;
    return {...work,lifecycleStatus:isOrderClosed(o)?'Closed':work.status,...(u.role==='Tailor'?{karigarWorkFee:(karigarPayments||[]).find(p=>p.employee===o.tailor)?.amount??null}:{karigarPayments:(karigarPayments||[]).filter(p=>p.employee===u.id)})};
  }
  return {...record,lifecycleStatus:isOrderClosed(o)?'Closed':o.status,...(!['Owner','Cashier'].includes(u.role)?{uploadToken:undefined,uploadExpiresAt:undefined}:{}),...(['Owner','Cashier'].includes(u.role)?{customerPayments:(customerPayments||[]).map(({fingerprint,...payment})=>payment)}:{}),...(['Owner','Cashier'].includes(u.role)?{karigarWorkFee:(karigarPayments||[]).find(p=>p.employee===o.tailor)?.amount??null}:{}),...(u.role==='Owner'?{karigarPayments:karigarPayments||[],...(wholeOrderWorkFeeArchive?{wholeOrderWorkFeeArchive}:{}),...(invoiceRevisions?{invoiceRevisions}:{})}:{})};
};
const view = u => ({
  staffLedger:staffLedgerRows(db).filter(r=>u.role==='Owner'||r.employee===u.id),
  suppliers:['Owner','Cashier'].includes(u.role)?(db.suppliers||[]).filter(r=>!r.deletedAt&&(u.role==='Owner'||r.store===u.store)):[],
  expenses:['Owner','Cashier'].includes(u.role)?cashbookRows(db).filter(r=>!r.deletedAt&&(u.role==='Owner'||r.store===u.store)):[],
  purchases:['Owner','Cashier'].includes(u.role)?(db.purchases||[]).filter(r=>!r.deletedAt&&(u.role==='Owner'||r.store===u.store)):[],
  integrations:{publicAppUrl:publicAppUrl(),whatsapp:db.stores.filter(s=>u.role==='Owner'||s.id===u.store).map(s=>whatsapp.snapshot(s.id))},
  messages:['Owner','Cashier'].includes(u.role)?(db.messages||[]).filter(m=>u.role==='Owner'||m.store===u.store).map(({id,store,orderId,offerId,event,state,created,acceptedAt,error})=>({id,store,orderId,offerId,event,state,created,acceptedAt,error})):[],
  activity: ['Owner','Cashier'].includes(u.role)?db.activity.filter(a => u.role === 'Owner' || a.store === u.store):[],
  offers: ['Owner','Cashier'].includes(u.role)?db.offers.filter(o => u.role === 'Owner' || o.store === u.store):[],
  attendance: ['Owner','Cashier'].includes(u.role) ? (db.attendance||[]).filter(record=>u.role==='Owner'||record.store===u.store) : [],
  employees: db.employees.filter(e => !e.deletedAt && e.role!=='Developer' && (u.role === 'Owner' || e.store === u.store) && (!['Sales Staff','Tailor','Karigar'].includes(u.role)||e.id===u.id||(u.role==='Tailor'&&e.role==='Karigar'))).map(e=>employeeView(e,u)),
  stores: db.stores.filter(s => u.role === 'Owner' || s.id === u.store).map(s=>['Owner','Cashier'].includes(u.role)?s:Object.fromEntries(['id','name','address','phone','gstin','state','stateCode','gstTreatment','gstRate','sac'].filter(key=>s[key]!==undefined).map(key=>[key,s[key]]))),
  orders: db.orders.filter(o=>canSeeOrder(u,o)).map(o=>visibleOrder(u,o))
});
function broadcast() {
  const persisted=save();
  void persisted.then(()=>{
    for(const client of streams){
      const account=db.employees.find(e=>e.id===client.user.id&&!e.deletedAt);
      if(!account){client.res.end();streams.delete(client);continue}
      if(!client.res.destroyed)client.res.write(`data: ${JSON.stringify(view(account))}\n\n`);
    }
    void flushNotifications().catch(()=>{});
  }).catch(()=>{for(const client of streams)client.res.end();streams.clear()});
  return persisted;
}

function fail(msg, status = 400) {
  throw Object.assign(new Error(msg), {
    status
  });
}
function revokeAccountSessions(id,keepToken){
  for(const [token,account] of sessions)if(account.id===id&&token!==keepToken)sessions.delete(token);
  for(const client of streams)if(client.user.id===id){client.res.end();streams.delete(client)}
}
const resetPassword=createPasswordReset({
  findAccount:(id,phone)=>{const number=whatsappNumber(phone);return number?db.employees.find(e=>e.id===id&&!e.deletedAt&&e.phone&&whatsappNumber(e.phone)===number):null},
  sendPassword:async(account,password)=>{
    const store=['Owner','Developer'].includes(account.role)?db.stores.find(s=>whatsapp.state(s.id)==='connected'):db.stores.find(s=>s.id===account.store&&whatsapp.state(s.id)==='connected');
    if(!store)fail('WhatsApp password delivery is unavailable. Ask the owner to connect the store WhatsApp.',503);
    await whatsapp.send(store.id,crypto.randomUUID(),whatsappNumber(account.phone),`Anand’s Atelier password reset\n\nUser ID: ${account.username}\nYour temporary password: ${password}\n\nValid for 15 minutes. Sign in and choose a new password immediately. Do not share this password. If you did not request this reset, contact the store owner.`);
  },
  savePassword:(account,password,expiresAt)=>{account.pinHash=hashPin(password);account.mustChangePassword=true;account.passwordExpiresAt=expiresAt;revokeAccountSessions(account.id);return broadcast()}
});
const developerRoutes=createDeveloperRoutes({db,save,broadcast,clean,verifyPin,hashPin,revokeAccountSessions,databaseInfo,databaseBackups});
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const send = async (s, data) => {
    if(s<400)try{await flushStorage()}catch(error){s=503;data={error:error.message}}
    if(res.destroyed||res.writableEnded)return;
    res.writeHead(s, {
      'Content-Type': 'application/json', 'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(data));
  };
  let user = sessions.get((req.headers.cookie || '').match(/atelier=([^;]+)/)?.[1]);
  if(user)user=db.employees.find(account=>account.id===user.id&&!account.deletedAt);
  try {
    if(url.pathname==='/api/health')return send(storageError()?503:200,{ok:!storageError(),database:databaseInfo().type,revision:process.env.RENDER_GIT_COMMIT||null,features:{automaticOfferSharing:true}});
    if(storageError())throw storageError();
    if(req.method==='POST'&&req.headers.origin){
      if(!allowedRequestOrigin(req.headers.origin,{production:process.env.NODE_ENV==='production',publicUrl:publicAppUrl(),host:req.headers.host}))fail('Request origin is not allowed',403);
    }
    if (url.pathname === '/api/events') {
      if(user?.role==='Developer')fail('Developer accounts use the developer console',403);
      if(user?.mustChangePassword)fail('Change your temporary password first',403);
      if (!user) return send(401, {
        error: 'Please sign in'
      });
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering':'no',
        Connection: 'keep-alive'
      });
      res.write(`data: ${JSON.stringify(view(user))}\n\n`);
      const c = {
        res,
        user
      };
      streams.add(c);
      res.on('close', () => streams.delete(c));
      return;
    }
    if (!url.pathname.startsWith('/api/')) {
      const root = path.resolve('dist');
      const candidate = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (candidate !== root && !candidate.startsWith(root + path.sep)) return send(403, {
        error: 'Forbidden'
      });
      const target = fs.existsSync(candidate) && fs.statSync(candidate).isFile() ? candidate : path.join(root, 'index.html');
      if (!fs.existsSync(target)) return send(404, {
        error: 'Run npm run build first'
      });
      res.writeHead(200, {
        'Cache-Control':'no-store',
        'Content-Type': target.endsWith('.js') ? 'application/javascript' : target.endsWith('.css') ? 'text/css' : target.endsWith('.svg') ? 'image/svg+xml' : 'text/html'
      });
      fs.createReadStream(target).pipe(res);
      return;
    }
    let body = {};
    if (req.method === 'POST') {
      let raw = '';
      for await (const c of req) {
        raw += c;
        if (raw.length > (url.pathname==='/api/reference'?29000000:7000000)) fail('File is too large', 413);
      }
      body = JSON.parse(raw || '{}');
    }
    if(url.pathname==='/api/payment-qr'&&req.method==='GET'){
      const invoice=db.orders.find(o=>o.invoiceToken===url.searchParams.get('token'))?.invoice;
      if(!invoice?.upi)fail('Payment QR not available',404);
      const svg=await QRCode.toString(invoice.upi,{type:'svg',margin:2,width:220});
      res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'no-store'});return res.end(svg);
    }
    if(url.pathname==='/api/password/reset'&&req.method==='POST'){
      const resetAccount=body.username?db.employees.find(e=>e.username?.toLowerCase()===String(body.username).trim().toLowerCase()&&!e.deletedAt):null;
      body.id=resetAccount?.id||'unknown';
      if(resetAccount&&!['Owner','Developer'].includes(resetAccount.role))fail('Employee passwords are managed by the admin. Ask your admin for a temporary password.',403);
      if(typeof body.username!=='string'||!body.username.trim()||typeof body.phone!=='string'||!registeredPhoneNumber(body.phone))fail('Select your account and enter the registered WhatsApp number');
      return send(200,await resetPassword({id:body.id,phone:body.phone,ip:req.socket.remoteAddress}));
    }
    if (url.pathname === '/api/login') {
      const e = db.employees.find(e => !e.deletedAt && (body.username?e.username?.toLowerCase()===String(body.username).trim().toLowerCase():e.id===body.id));
      if (!e || (e.passwordExpiresAt&&Date.parse(e.passwordExpiresAt)<Date.now()) || !verifyPin(body.password??body.pin, e.pinHash)) fail('Incorrect password or expired temporary password', 401);
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, e);
      res.setHeader('Set-Cookie', `atelier=${token}; HttpOnly; SameSite=Strict; Path=/${process.env.NODE_ENV==='production'?'; Secure':''}`);
      return send(200, clean(e));
    }
    if (url.pathname === '/api/team') return send(200,user?.role==='Owner'?db.employees.filter(e=>!e.deletedAt&&e.role!=='Developer').map(clean):[]);
    if (url.pathname === '/api/offer') {
      const offer = db.offers.find(o => o.id === url.searchParams.get('id'));
      if (!offer) fail('Offer not found', 404);
      return send(200, offer);
    }
    if(url.pathname==='/api/invoice'){const order=db.orders.find(o=>o.invoiceToken===url.searchParams.get('token'));if(!order?.invoice)fail('Invoice not found',404);return send(200,order.invoice)}
    if (url.pathname === '/api/public') {
      const o = db.orders.find(o => o.tracking === url.searchParams.get('code')?.trim().toUpperCase());
      if (!o) fail('No order found. Please check your unique tracking number.', 404);
      return send(200, {
        garment: o.garment,
        outfits: customerOutfits(o),
        status: customerStatus(o.status),lifecycleStatus:isOrderClosed(o)?'Closed':customerStatus(o.status),
        due: o.due,
        history: customerHistory(o.history),
        store: db.stores.find(s => s.id === o.store)?.name
      });
    }
    if (url.pathname === '/api/reference') {
      const o = db.orders.find(o => o.uploadToken === (body.token || url.searchParams.get('token')));
      if (!o) fail('This link is invalid.', 404);
      if (o.status === 'Delivered' || Date.now() > new Date(o.uploadExpiresAt||new Date(new Date(o.created).getTime()+7*86400000).toISOString()).getTime()) fail('This upload link has expired.');
      if (req.method === 'POST') {
        const suggestion=typeof body.suggestion==='string'?body.suggestion.trim():'';
        const images=Array.isArray(body.images)?body.images:body.image?[body.image]:[];
        if(!images.length&&!suggestion)fail('Please add a reference image or a suggestion');
        if(suggestion.length>2000)fail('Keep suggestions within 2,000 characters');
        if(images.some(image=>typeof image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(image)||image.length>5600000))fail('Choose JPG, PNG or WebP images under 4 MB');
        if([...o.references,...images].reduce((n,image)=>n+image.length,0)>5600000)fail('Use smaller images: reference images can total up to 4 MB combined.');
        if(o.references.length+images.length>5)fail('Maximum 5 reference images per quotation');
        const submittedAt=new Date().toISOString();
        o.references.push(...images);
        o.referenceSubmissions??=[];
        o.referenceSubmissions.push({id:crypto.randomUUID(),images,suggestion,submittedAt});
        db.activity.unshift({store:o.store,text:o.customer+' · reference designs / suggestions submitted',at:submittedAt});
        broadcast();
      }
      return send(200, {garment:o.garment,count:o.references.length,remainingImageCharacters:Math.max(0,5600000-o.references.reduce((n,image)=>n+image.length,0)),store:db.stores.find(s=>s.id===o.store)?.name,expiresAt:(o.uploadExpiresAt||new Date(new Date(o.created).getTime()+7*86400000).toISOString())});
    }
    if (!user && url.pathname === '/api/me') return send(200, null);
    if (!user) return send(401, { error: 'Please sign in' });
    if(user.mustChangePassword&&!['/api/me','/api/logout','/api/password/change'].includes(url.pathname))fail('Change your temporary password first',403);
    if(await developerRoutes({req,url,body,user,send}))return;
    if(user.role==='Developer'&&!['/api/me','/api/logout','/api/password/change','/api/account/update'].includes(url.pathname))fail('Developer account is isolated from staff routes',403);
    if(financeRoutes({req,url,body,user,send}))return;
    if(url.pathname==='/api/account/update'&&req.method==='POST'){
      if(!['Owner','Developer'].includes(user.role))fail('Your user ID is managed by the admin. Contact your admin to change it.',403);
      if(!verifyPin(body.currentPassword,user.pinHash))fail('Current password is incorrect');
      const username=String(body.username||'').trim();
      if(!/^[a-zA-Z0-9._-]{3,50}$/.test(username))fail('User ID must be 3–50 letters, numbers, dots, underscores or hyphens');
      if(db.employees.some(e=>!e.deletedAt&&e.id!==user.id&&e.username?.toLowerCase()===username.toLowerCase()))fail('User ID is already in use',409);
      user.username=username;revokeAccountSessions(user.id,(req.headers.cookie||'').match(/atelier=([^;]+)/)?.[1]);broadcast();return send(200,clean(user));
    }
    if(url.pathname==='/api/password/change'&&req.method==='POST'){
      if(!['Owner','Developer'].includes(user.role)&&!user.mustChangePassword)fail('Your password is managed by the admin. Ask your admin to issue a temporary password.',403);
      if(!verifyPin(body.currentPassword,user.pinHash))fail('Current password is incorrect',400);
      if(user.passwordExpiresAt&&Date.parse(user.passwordExpiresAt)<Date.now())fail('Temporary password expired. Request another reset.',400);
      if(typeof body.newPassword!=='string'||body.newPassword.length<8||body.newPassword.length>128)fail('Use a new password of 8–128 characters');
      if(verifyPin(body.newPassword,user.pinHash))fail('Choose a password different from the current one');
      user.pinHash=hashPin(body.newPassword);delete user.passwordExpiresAt;delete user.mustChangePassword;
      revokeAccountSessions(user.id,(req.headers.cookie||'').match(/atelier=([^;]+)/)?.[1]);broadcast();
      return send(200,clean(user));
    }
    if(user.mustChangePassword&&!['/api/logout','/api/me'].includes(url.pathname))fail('Change your temporary password before continuing',403);
    if(url.pathname==='/api/profile/phone'&&req.method==='POST'){
      if(user.role!=='Owner')fail('Your recovery number is managed by the admin. Contact your admin to change it.',403);
      if(!verifyPin(body.currentPassword,user.pinHash))fail('Current password is incorrect');
      const phone=registeredPhoneNumber(body.phone);if(!phone)fail('Enter a valid WhatsApp number');
      user.phone=phone;broadcast();return send(200,clean(user));
    }
    if(url.pathname==='/api/employees/phone'&&req.method==='POST'){
      if(user.role!=='Owner')fail('Owner access required',403);
      const employee=db.employees.find(e=>e.id===body.id&&!e.deletedAt&&e.role!=='Developer');if(!employee)fail('User not found',404);
      const phone=registeredPhoneNumber(body.phone);if(!phone)fail('Enter a valid WhatsApp number');
      employee.phone=phone;broadcast();return send(200,{ok:true});
    }
    if(url.pathname==='/api/whatsapp'){
      const id=body.store||url.searchParams.get('store');
      if(!['Owner','Cashier'].includes(user.role)||(user.role==='Cashier'&&user.store!==id))fail('Owner or cashier access required',403);
      if(!db.stores.some(s=>s.id===id))fail('Store not found',404);
      if(req.method==='GET')return send(200,whatsapp.snapshot(id,true));
      if(req.method!=='POST')fail('Method not allowed',405);
      if(body.action==='connect'){void whatsapp.start(id).catch(()=>{});return send(202,{...whatsapp.snapshot(id),state:'starting'});}
      if(body.action==='share'){if(user.role!=='Owner')fail('Owner access required to share connections across stores',403);return send(200,await whatsapp.link(id,body.sourceStore));}
      if(body.action==='disconnect')return send(200,await whatsapp.stop(id,{forget:true}));
      fail('Choose a WhatsApp connection action');
    }
    if(url.pathname==='/api/reference/resend'){
      if(req.method!=='POST')fail('Method not allowed',405);
      const order=db.orders.find(o=>o.id===body.id);if(!order)fail('Order not found',404);
      if(!['Owner','Cashier'].includes(user.role)||(user.role!=='Owner'&&order.store!==user.store))fail('Access denied',403);
      if(order.status==='Delivered')fail('Delivered orders cannot receive new designs',409);
      if(!whatsappNumber(order.phone))fail('Add a valid customer WhatsApp number');
      order.uploadToken=crypto.randomBytes(20).toString('hex');order.uploadExpiresAt=new Date(Date.now()+7*86400000).toISOString();
      queueNotification(order,'Design references requested');await broadcast();return send(200,{ok:true,queued:true});
    }
    if(url.pathname==='/api/whatsapp/send'&&req.method==='POST'){
      let message;
      if(body.offerId&&body.audience==='all'){
        const offer=db.offers.find(o=>o.id===body.offerId);if(!offer)fail('Offer not found',404);
        if(!['Owner','Cashier'].includes(user.role))fail('Owner or cashier access required',403);
        const recipients=offerRecipients(db.orders,offer,user);
        for(const [to,order] of recipients)queueOffer({offer,store:order.store,to,customer:order.customer,persist:false});
        broadcast();return send(200,{queued:recipients.size});
      }
      if(body.offerId){
        const offer=db.offers.find(o=>o.id===body.offerId),store=body.store,to=whatsappNumber(body.phone);
        if(!['Owner','Cashier'].includes(user.role)||(user.role==='Cashier'&&user.store!==store))fail('Owner or cashier access required',403);
        if(!offer||(offer.store!=='all'&&offer.store!==store))fail('Offer not found for this store',404);
        const customer=db.orders.find(o=>o.store===store&&o.phone&&whatsappNumber(o.phone)===to);
        if(!customer)fail('Select a customer from this store');
        message=queueOffer({offer,store,to,customer:customer.customer});
      }else{
        const order=db.orders.find(o=>o.id===body.orderId);
        if(!order)fail('Order not found',404);
        if(!canSeeOrder(user,order))fail('Access denied',403);
        const events={reference:'Design references requested',bill:'Bill finalised',reminder:'Payment reminder',update:'Order updated'};
        if(!events[body.kind])fail('Choose a message type');
        if(user.role==='Sales Staff'&&body.kind!=='reference')fail('Owner or cashier access required',403);
        if(['Tailor','Karigar'].includes(user.role)&&(body.kind!=='update'||!canSeeOrder(user,order)))fail('Access denied',403);
        if(['bill','reminder'].includes(body.kind)&&!order.invoice)fail('Generate the invoice first');
        message=queueNotification(order,events[body.kind]);
      }
      if(!message)fail('Add a valid WhatsApp number including country code');
      await sendNotificationNow(message);
      if (message.state !== 'accepted') fail(message.error || 'This message is already being sent.', 409);
      return send(200,{id:message.id,state:message.state});
    }
    if (url.pathname === '/api/me') return send(200, clean(user));
    if(url.pathname==='/api/payroll'){
      if(req.method==='GET')return send(200,payrollPreview(db,url.searchParams.get('employee'),url.searchParams.get('period'),user));
      if(req.method!=='POST')fail('Method not allowed',405);
      const result=postSalary(db,body,user);if(!result.duplicate)await broadcast();return send(200,{ok:true,...result});
    }
    if (url.pathname === '/api/data') return send(200, view(user));
    if (url.pathname === '/api/logout') {
      for (const [key, e] of sessions) if (e.id === user.id) sessions.delete(key);
      res.setHeader('Set-Cookie', 'atelier=; Max-Age=0; Path=/');
      return send(200, {
        ok: true
      });
    }
    if (req.method !== 'POST') fail('Not found', 404);
    if (url.pathname === '/api/attendance') {
      const {store,date,entries}=body;
      if (!['Owner','Cashier'].includes(user.role)||(user.role==='Cashier'&&user.store!==store)) fail('Owner or cashier access required',403);
      if (!db.stores.some(item=>item.id===store)) fail('Store not found',404);
      const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
      const parsed=new Date(date+'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||date>today) fail('Choose a valid attendance date');
      if (!entries||typeof entries!=='object'||Array.isArray(entries)) fail('Enter employee attendance');
      const allowed=['','Present','Half day','Absent','Paid leave','Unpaid leave','Weekly off','Holiday'];
      for (const [employee,status] of Object.entries(entries)) {
        if (!db.employees.some(item=>item.id===employee&&item.store===store&&item.role!=='Owner')||!allowed.includes(status)) fail('Invalid employee or attendance status');
      }
      const changed=(db.attendance||[]).filter(record=>record.store===store&&record.date===date&&Object.hasOwn(entries,record.employee)&&record.status!==entries[record.employee]);
      db.attendanceHistory??=[];
      for(const record of changed)db.attendanceHistory.push({...record,changedBy:user.id,changedAt:new Date().toISOString(),newStatus:entries[record.employee]||'Unmarked'});
      const records=(db.attendance||[]).filter(record=>!(record.store===store&&record.date===date&&Object.hasOwn(entries,record.employee)));
      for (const [employee,status] of Object.entries(entries)) {
        if (status) records.push({store,date,employee,status,markedBy:user.id,updatedAt:new Date().toISOString()});
      }
      db.attendance=records;
      broadcast();
      return send(200,{ok:true});
    }
    if(body.initialPaymentMethod&&!['Cash','CC','Current Account','Unrecorded'].includes(body.initialPaymentMethod))fail('Choose an advance payment method');
    if (url.pathname === '/api/orders') {
      if (!['Owner', 'Cashier', 'Sales Staff'].includes(user.role)) fail('Access denied', 403);
      const customerPhone=registeredPhoneNumber(body.phone);
      if(!customerPhone)fail('Enter a valid customer WhatsApp number with the correct country code');
      if (!body.customer?.trim()) fail('Customer name is required');
      const quoteDetails=validateQuotationDetails(body);
      if (!db.stores.some(s => s.id === body.store)) fail('Choose a store');
      if (user.role !== 'Owner' && body.store !== user.store) fail('Access denied', 403);
      if (!Number.isFinite(Number(body.paid)) || Number(body.paid) < 0 || Number(body.paid) > quoteDetails.amount) fail('Check quotation and advance amounts');
      const order = {
        ...body,
        ...quoteDetails,
        fabric:String(body.fabric||'').trim(),
        phone:'+'+customerPhone,
        ...validateMeasurements(body.measurements,body.measurementUnit||'in'),
        id: `AT-${Math.max(1048, ...db.orders.map(o => Number(o.id.slice(3)))) + 1}`,
        tracking: crypto.randomBytes(8).toString('hex').toUpperCase(),
        status: 'Awaiting approval',
        tailor: '',
        createdBy: user.id,
        karigarPayments: [],
        created: new Date().toISOString().slice(0, 10),
        billingBaseAmount:undefined,discount:undefined,responsibleTailor:undefined,quotationApproval:undefined,outfitAssignments:undefined,outfitProgress:undefined,wholeOrderWorkFeeArchive:undefined,customerPayments:undefined,
        quotationAmount: quoteDetails.amount,
        amount: quoteDetails.amount,
        paid: Number(body.paid),
        uploadToken: crypto.randomBytes(20).toString('hex'),
        invoice: null,
        invoiceToken: null,
        referenceSubmissions: [],
        references: [],
        history: [{
          status: 'Awaiting approval',
          at: new Date().toISOString()
        }]
      };
      db.orders.unshift(order);
queueNotification(order,'Design references requested');
      db.activity.unshift({
        store: order.store,
        text: `${order.customer} · new quotation created`,
        at: new Date().toISOString()
      });
      broadcast();
      return send(200, order);
    }
    if (['/api/customer/edit','/api/quotation/edit'].includes(url.pathname)) {
      const order=db.orders.find(o=>o.id===body.id);
      if (!order) fail('Order not found',404);
      if (!['Owner','Cashier','Sales Staff'].includes(user.role)||(user.role!=='Owner'&&user.store!==order.store)) fail('Access denied',403);
      if(!canSeeOrder(user,order))fail('Access denied',403);
      const quotation=url.pathname==='/api/quotation/edit';
      if(order.invoice&&user.role!=='Owner')fail('This billed quotation is locked. Only the owner can revise it.',409);
      if(quotation&&!order.invoice&&order.status!=='Awaiting approval')fail('This quotation is locked',409);
      const customer=String(body.customer||'').trim();
      const customerPhone=registeredPhoneNumber(body.phone),phone=customerPhone?'+'+customerPhone:'';
      if(!customer||!customerPhone)fail('Enter a customer name and a valid international WhatsApp number');
      const customerAddress=String(body.customerAddress||'').trim().slice(0,500);
      const reviseBill=(source,draft)=>{
        draft.billingBaseAmount??=source.invoice.baseAmount??source.amount;
        draft.discount??=source.invoice.discount??{type:'none',value:0,amount:0};
        draft.invoiceRevisions??=[];
        draft.invoiceRevisions.push({invoice:structuredClone(source.invoice),changedAt:new Date().toISOString(),changedBy:user.id});
        createInvoice(draft,db.stores.find(s=>s.id===draft.store),user.name,db,{revise:true});
      };
      if(quotation){
        if(order.invoice&&Number(body.invoiceRevision)!==order.invoice.revision)fail('The bill changed. Reopen owner editing to load the latest revision.',409);
        const quoteDetails=validateQuotationDetails(body,order),paid=order.invoice?order.paid:Number(body.paid);
        if(order.invoice&&body.paid!==undefined&&Number(body.paid)!==order.paid)fail('Record customer payments separately in the Final bill tab');
        if(order.outfitAssignments){
          const before=outfitProgress(order).map(item=>item.id).sort(),after=outfitProgress({...order,...quoteDetails}).map(item=>item.id).sort();
          if(JSON.stringify(before)!==JSON.stringify(after))fail('Keep assigned outfit items and quantities unchanged. Create a separate quotation for additional outfits.',409);
        }
        const pricing=order.invoice?calculateBill(quoteDetails.amount,order.invoice.discount?.type??'none',order.invoice.discount?.value??0):{amount:quoteDetails.amount};
        if(!Number.isFinite(paid)||paid<0||paid>pricing.amount)fail('Updated bill cannot be below payments already received');
        const draft={...structuredClone(order),...(!order.invoice&&body.initialPaymentMethod?{initialPaymentMethod:body.initialPaymentMethod}:{}),measurementsUpdatedAt:new Date().toISOString(),customer,phone,customerAddress,...quoteDetails,quotationApproval:null,fabric:body.fabric===undefined?(order.fabric||''):String(body.fabric).trim(),notes:String(body.notes||''),...validateMeasurements(body.measurements,body.measurementUnit||order.measurementUnit||'in'),...pricing,paid,quotationAmount:quoteDetails.amount};
        if(order.invoice){
          reviseBill(order,draft);
          draft.history.push({status:'Quotation and bill revised by owner',at:new Date().toISOString()});
        }
        Object.assign(order,draft);
        if(order.invoice){queueNotification(order,'Invoice updated');db.activity.unshift({store:order.store,text:order.customer+' · quotation and bill revised by owner',at:new Date().toISOString()})}
      }else{
        const previousPhone=(order.phone||'').replace(/\D/g,'');
        const changes=[];
        for(const record of db.orders){
          if(record.store!==order.store||!canSeeOrder(user,record)||(record.invoice&&user.role!=='Owner'))continue;
          if(previousPhone?(record.phone||'').replace(/\D/g,'')!==previousPhone:record.id!==order.id)continue;
          const draft={...structuredClone(record),customer,phone,customerAddress,...(!record.invoice?{quotationApproval:null}:{})};
          if(record.invoice)reviseBill(record,draft);
          changes.push({record,draft});
        }
        for(const {record,draft} of changes){Object.assign(record,draft);if(record.invoice)queueNotification(record,'Invoice updated')}
      }
      broadcast();
      return send(200,visibleOrder(user,order));
    }
    if(url.pathname==='/api/whatsapp/retry'){
      const message=(db.messages||[]).find(m=>m.id===body.id);
      if(!message)fail('Message not found',404);
      if(!['Owner','Cashier'].includes(user.role)||(user.role==='Cashier'&&user.store!==message.store))fail('Access denied',403);
      if(message.state!=='failed'||!message.text)fail('Only confirmed failed messages can be retried',409);
      const order=db.orders.find(o=>o.id===message.orderId);
      if(order&&whatsappNumber(order.phone)!==whatsappNumber(message.to))fail('Customer number changed. Send a fresh message from the order.',409);
      if(!whatsappNumber(message.to))fail('Correct the customer number and queue a fresh message',400);
      message.to=whatsappNumber(message.to);
      await sendNotificationNow(message);
      if(message.state!=='accepted')fail(message.error||'This message is already being sent.',409);
      return send(200,{ok:true});
    }
    if(url.pathname==='/api/customer-payment'){
      if(req.method!=='POST')fail('Method not allowed',405);
      const original=db.orders.find(order=>order.id===body.id);if(!original)fail('Order not found',404);
      const order=structuredClone(original),result=receiveCustomerPayment(order,body,user);
      if(!result.duplicate){
        createInvoice(order,db.stores.find(store=>store.id===order.store),user.name,db);
        Object.assign(original,order);queueNotification(original,'Invoice updated');
        db.activity.unshift({store:order.store,text:`${order.customer} · payment received ₹${result.payment.amount}${order.paid>=order.amount?' · bill settled':''}`,at:result.payment.at});
        broadcast();
      }
      return send(200,visibleOrder(user,original));
    }
    if(url.pathname==='/api/employee-ledger'){
      if(req.method!=='POST')fail('Method not allowed',405);
      const result=addStaffLedgerEntry(db,body,user);if(!result.duplicate)await broadcast();return send(200,{ok:true,id:result.entry.id});
    }
    if(url.pathname==='/api/karigar-payment/bulk'){
      if(req.method!=='POST')fail('Method not allowed',405);
      const result=settleKarigarBatch(db,body,user);if(!result.duplicate)await broadcast();return send(200,{ok:true,...result});
    }
    if(url.pathname==='/api/karigar-payment'){
      if(user.role!=='Owner')fail('Only the owner can record karigar payments',403);
      const order=db.orders.find(o=>o.id===body.id);
      if(!order)fail('Order not found',404);
      const itemPayment=body.itemId?(order.karigarPayments||[]).find(p=>p.itemId===body.itemId&&p.employee===(body.employee||assignmentFor(order,body.itemId).employee)):null;
      if(body.itemId&&!itemPayment)fail('Outfit payment record not found',404);
      const worker=db.employees.find(e=>e.id===(itemPayment?.employee||body.employee||order.tailor)&&!e.deletedAt&&e.role==='Karigar');
      if(!worker)fail('Assign a karigar to this order first',409);
      const previous=itemPayment||(order.karigarPayments||[]).find(p=>p.employee===worker.id&&!p.itemId);
      if(body.paymentDelta!==undefined){
        if(!previous||!Number.isFinite(previous.amount))fail('Set the work fee first');
        if(typeof body.requestId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId))fail('Reopen the payment form');
        if(previous.history?.some(entry=>entry.requestId===body.requestId)){return send(200,{ok:true})}
        const delta=Number(body.paymentDelta);
        if(!body.requestId||!Number.isFinite(delta)||delta<=0||Math.abs(delta*100-Math.round(delta*100))>1e-5)fail('Enter a valid payment amount');
        if(Number(body.expectedPaid)!==Number(previous.paid||0))fail('This payment changed. Reopen the form.',409);
        body.note??=previous.note;body.amount=previous.amount;body.paid=Math.round(((previous.paid||0)+delta)*100)/100;
      }
      const amount=Number(body.amount),paid=Number(body.paid);
      if(paid<Number(previous?.paid||0))fail('Recorded payments cannot be reduced. Contact the owner to review the ledger.',409);
      if(body.method&&!['Cash','CC','Current Account'].includes(body.method))fail('Choose Cash, CC or Current Account');
      if(!Number.isFinite(amount)||!Number.isFinite(paid)||amount<0||paid<0||paid>amount)fail('Enter a valid work fee and payment received');
      order.karigarPayments??=[];
      let payment=itemPayment||order.karigarPayments.find(p=>p.employee===worker.id&&!p.itemId);
      if(body.itemId&&amount!==payment.amount)fail('Change the outfit work fee in its assignment controls');
      if(!payment){payment={employee:worker.id,history:[]};order.karigarPayments.push(payment)}
      Object.assign(payment,{amount,paid,note:String(body.note||'').trim().slice(0,500),updatedAt:new Date().toISOString(),updatedBy:user.id});
      payment.history??=[];payment.history.push({id:crypto.randomUUID(),method:body.method||'Cash',requestId:body.requestId,delta:body.paymentDelta===undefined?undefined:Number(body.paymentDelta),amount,paid,note:payment.note,at:payment.updatedAt,by:user.id});
      broadcast();return send(200,{ok:true});
    }
    if (url.pathname === '/api/order') {
      const original = db.orders.find(o => o.id === body.id);
const o=original?structuredClone(original):null;
      if (!o) fail('Order not found', 404);
      if (user.role !== 'Owner' && o.store !== user.store) fail('Access denied', 403);
      if(user.role==='Karigar')fail('Karigars cannot change work status or assignments',403);
      const wasPending=!o.invoice;
      if(body.action!==undefined&&!['approveQuotation','generateBill','assignTask','outfitProgress','assignOutfit','splitWorkFee','saveOutfitWork'].includes(body.action))fail('Invalid order action');
      if(body.action==='approveQuotation'){
        if(!['Owner','Cashier'].includes(user.role))fail('Only an owner or cashier can approve quotations',403);
        if(o.invoice)fail('This quotation has already been billed',409);
        if(Object.keys(body).some(key=>!['id','action'].includes(key)))fail('Save quotation changes before approving');
        o.quotationApproval={at:new Date().toISOString(),by:user.id,amount:o.amount,fingerprint:quotationFingerprint(o)};
        Object.assign(original,o);db.activity.unshift({store:o.store,text:o.customer+' · quotation approved',at:o.quotationApproval.at});
        broadcast();return send(200,visibleOrder(user,o));
      }
      if(body.action==='saveOutfitWork'){saveOutfitWork(o,body,user,db.employees);const changed=outfitProgress(o).filter(item=>outfitProgress(original).find(previous=>previous.id===item.id)?.status!==item.status);Object.assign(original,o);if(changed.length){queueNotification(o,'Order updated',changed);db.activity.unshift({store:o.store,text:o.customer+' · '+changed.map(item=>item.description+': '+item.status).join(', '),at:new Date().toISOString()});}broadcast();return send(200,visibleOrder(user,o));}
      if(body.action==='splitWorkFee'){splitWorkFee(o,body,user);Object.assign(original,o);broadcast();return send(200,visibleOrder(user,o));}
      if(body.action==='assignOutfit'){
        assignOutfit(o,body,user,db.employees);Object.assign(original,o);broadcast();return send(200,visibleOrder(user,o));
      }
      if(o.outfitAssignments&&(body.tailor!==undefined||body.karigarFee!==undefined))fail('Assign each outfit separately using its assignment controls',409);
      if(o.outfitAssignments&&['Tailor','Karigar'].includes(user.role)&&body.status!==undefined&&body.action!=='outfitProgress'&&outfitProgress(o).some(item=>!seesOutfit(user,o,item.id)))fail('Update your outfits individually; other outfits belong to different craftspeople',403);
      if(body.action==='outfitProgress'){
        if(!['Owner','Cashier','Tailor','Karigar'].includes(user.role)||!canSeeOrder(user,o))fail('Access denied',403);
        if(!o.invoice)fail('Generate the bill before updating outfit progress',409);
        const piece=outfitProgress(o).find(item=>item.id===body.itemId);
        if(!piece)fail('Outfit not found');
        if(!assignmentFor(o,piece.id).employee)fail('Assign this outfit before updating its progress',409);
        if(['Tailor','Karigar'].includes(user.role)&&!seesOutfit(user,o,piece.id))fail('Access denied',403);
        if(Object.keys(body).some(key=>!['id','action','itemId','status'].includes(key)))fail('Only outfit progress can be changed here');
        if(['Tailor','Karigar'].includes(user.role)&&(o.status==='Delivered'||body.status==='Delivered'))fail('Only an owner or cashier can mark delivery',403);
        updateOutfitProgress(o,body.itemId,body.status,user.id);
        Object.assign(original,o);
        const item=outfitProgress(o).find(item=>item.id===body.itemId);
        original.history.push({status:`${item.description} · ${body.status}`,at:new Date().toISOString()});
        queueNotification(o,'Order updated',[item]);db.activity.unshift({store:o.store,text:o.customer+' · '+item.description+': '+item.status,at:new Date().toISOString()});broadcast();return send(200,visibleOrder(user,o));
      }
      const discountFields=['baseAmount','discountType','discountValue'];
      if(['Tailor','Karigar'].includes(user.role)&&(body.action==='generateBill'||discountFields.some(key=>body[key]!==undefined)))fail('Billing access denied',403);
      if(body.action==='generateBill'){
        if(!['Owner','Cashier'].includes(user.role))fail('Only an owner or cashier can generate a bill',403);
        if(o.invoice)fail('This quotation has already been billed',409);
        if(body.tailor!==undefined||body.status!==undefined||body.karigarFee!==undefined)fail('Use Assign task after generating the bill');
        Object.assign(o,calculateBill(body.baseAmount,body.discountType??'none',body.discountValue??0));
        if(o.amount<o.paid)fail('Discounted bill cannot be below payments already received');
        if(!original.quotationApproval||original.quotationApproval.fingerprint!==quotationFingerprint(original))fail('Approve the current quotation before preparing the final bill',409);
        if(Number(body.baseAmount)!==original.quotationApproval.amount)fail('Use the approved quotation amount. Update and approve the quotation again to change its price.',409);
        o.status=o.tailor?'Cutting':'Awaiting assignment';
      }else if(discountFields.some(key=>body[key]!==undefined))fail(o.invoice?'Issued invoice price and discount are locked':'Set discounts in Final bill generation',409);
      if(body.action==='assignTask'){
        if(!o.invoice)fail('Generate the final bill before assigning the task',409);
        if(['amount','paid',...discountFields,'customerGstin','customerAddress','supplyState','supplyStateCode','invoiceTerms'].some(key=>body[key]!==undefined))fail('Save billing changes in the Final bill tab');
        if(!body.tailor)fail('Select a craftsperson');
      }
if (['Tailor','Karigar'].includes(user.role)) {
        if (!canSeeOrder(user,o) || ['Awaiting approval','Delivered'].includes(o.status)) fail('Access denied',403);
        if (body.tailor!==undefined || body.karigarFee!==undefined) {
          if(user.role!=='Tailor')fail('Only a tailor can assign their work to a karigar',403);
          if(['amount','paid','baseAmount','discountType','discountValue','customerGstin','supplyState','supplyStateCode','customerAddress','invoiceTerms'].some(key=>body[key]!==undefined))fail('Billing access denied',403);
          const assigned=db.employees.find(e=>!e.deletedAt&&e.id===body.tailor&&e.role==='Karigar'&&e.store===o.store);
          if(!assigned)fail('Select a karigar from this store');
          o.responsibleTailor=user.id;
          o.tailor=assigned.id;
        }
        if(body.status!==undefined){
          if(!['Cutting','In stitching','Ready for trial','Ready for delivery'].includes(body.status))fail('Access denied',403);
          o.status=body.status;
        }
      } else {
        if (!['Owner', 'Cashier'].includes(user.role)) fail('Only an owner or cashier can bill and assign work', 403);
        if (body.tailor !== undefined) {
          if (!db.employees.some(e => !e.deletedAt && e.id === body.tailor && ['Tailor','Karigar'].includes(e.role) && e.store === o.store)) fail('Select a tailor from this store');
          if(o.tailor!==body.tailor)o.responsibleTailor=null;
          o.tailor = body.tailor;
        }
        if (body.status) {
          if (!['Cutting', 'In stitching', 'Ready for trial', 'Ready for delivery', 'Delivered'].includes(body.status)) fail('Invalid status');
          o.status = body.status;
        }
        if(body.action==='generateBill'&&body.amount!==undefined)fail('The discounted bill total is calculated automatically');
        if (o.invoice && body.amount != null && Number(body.amount)!==o.amount) fail('Issued invoice price is locked',409);
        if (body.amount !== undefined && body.amount !== null) {
          if (!Number.isFinite(Number(body.amount)) || Number(body.amount) <= 0 || Number(body.amount) < o.paid) fail('Final bill cannot be below payments received');
          o.amount = Number(body.amount);
        }
        if (body.paid !== undefined) {
          if (!Number.isFinite(Number(body.paid)) || Number(body.paid) < 0 || Number(body.paid) > o.amount) fail('Invalid payment');
          o.paid = Number(body.paid);
        }
      }
      if(body.action==='generateBill'&&o.paid>original.paid){
        if(body.paymentMethod&&!['Cash','CC','Current Account'].includes(body.paymentMethod))fail('Choose a payment method');
        o.customerPayments??=[];o.customerPayments.push({id:crypto.randomUUID(),amount:Math.round((o.paid-original.paid)*100)/100,paidBefore:original.paid,paidAfter:o.paid,method:body.paymentMethod||'Unrecorded',mode:o.paid>=o.amount?'full':'partial',at:new Date().toISOString(),by:user.id,reference:'Received with bill generation'});
      }
      const assignedWorker=db.employees.find(e=>e.id===o.tailor&&!e.deletedAt);
      if(body.karigarFee!==undefined||body.tailor!==undefined){
        if(assignedWorker?.role==='Karigar'){
          o.karigarPayments??=[];
          let payment=o.karigarPayments.find(p=>p.employee===o.tailor);
          const raw=body.karigarFee??payment?.amount;
          const amount=Number(raw);
          if(raw==null||String(raw).trim()===''||!Number.isFinite(amount)||amount<=0||Math.abs(amount*100-Math.round(amount*100))>1e-7)fail('Enter a karigar work price greater than zero, with up to two decimal places');
          if(amount<(payment?.paid||0))fail('Karigar work price cannot be below payments already recorded');
          if(!payment){payment={employee:o.tailor,paid:0,note:'',history:[]};o.karigarPayments.push(payment)}
          if(payment.amount!==amount){
            Object.assign(payment,{amount,updatedAt:new Date().toISOString(),updatedBy:user.id});
            payment.history??=[];
            payment.history.push({amount,paid:payment.paid,at:payment.updatedAt,by:user.id,event:'Work price set'});
          }
        }else if(body.karigarFee!==undefined)fail('A work price can only be set for a karigar');
      }
      if(['Owner','Cashier'].includes(user.role)){
        if(!o.invoice){for(const key of ['customerGstin','supplyState','supplyStateCode'])if(typeof body[key]==='string')o[key]=body[key].trim().slice(0,100);}
        if(!o.invoice&&typeof body.customerAddress==='string')o.customerAddress=body.customerAddress.trim().slice(0,500);
        if(!o.invoice&&typeof body.invoiceTerms==='string')o.invoiceTerms=body.invoiceTerms.trim().slice(0,1500);
        if(o.status!=='Awaiting approval'){
          if(!o.tailor&&!Object.values(o.outfitAssignments||{}).some(task=>task.employee)&&body.action!=='generateBill'&&o.status!=='Awaiting assignment')fail('Assign a tailor before generating the invoice');
          createInvoice(o,db.stores.find(s=>s.id===o.store),user.name,db);
        }
      }
      if(body.status!==undefined||original.status!==o.status)setAllOutfitProgress(o,o.status,user.id);
      const event=wasPending&&o.invoice?'Bill finalised':original.amount!==o.amount||original.paid!==o.paid?'Invoice updated':original.status!==o.status?'Order updated':null;
      if(!o.invoice&&o.quotationApproval?.fingerprint!==quotationFingerprint(o))o.quotationApproval=null;
      Object.assign(original,o);
      if(event)queueNotification(o,event);
original.history.push({
        status: o.status,
        at: new Date().toISOString()
      });
      db.activity.unshift({
        store: o.store,
        text: `${o.customer} · ${o.status.toLowerCase()}`,
        at: new Date().toISOString()
      });
      broadcast();
      return send(200, visibleOrder(user,o));
    }
    if(url.pathname==='/api/employees/edit'&&req.method==='POST'){
      if(user.role!=='Owner')fail('Owner access required',403);
      const employee=db.employees.find(e=>e.id===body.id&&!e.deletedAt&&e.role!=='Developer');if(!employee)fail('User not found',404);
      const name=String(body.name||'').trim(),phone=body.phone?registeredPhoneNumber(body.phone):'';
      if(!name||name.length>100||(body.phone&&!phone))fail('Enter a name and valid WhatsApp number');
      const role=employee.role==='Owner'?'Owner':body.role,store=employee.role==='Owner'?'all':body.store;
      if(employee.role!=='Owner'&&(!['Cashier','Sales Staff','Tailor','Karigar'].includes(role)||!db.stores.some(s=>s.id===store)))fail('Choose a valid role and store');
      const username=body.username===undefined?employee.username:String(body.username).trim();
      if(body.username!==undefined&&(!/^[a-zA-Z0-9._-]{3,50}$/.test(username)||employee.role==='Owner'))fail('Enter a valid employee user ID; owners change their own ID from their profile');
      if(db.employees.some(e=>!e.deletedAt&&e.id!==employee.id&&e.username?.toLowerCase()===username?.toLowerCase()))fail('This user ID is already in use',409);
      const usernameChanged=username!==employee.username;
      const accessChanged=employee.role!==role||employee.store!==store;
      if(accessChanged&&db.orders.some(o=>(o.tailor===employee.id||o.responsibleTailor===employee.id||Object.values(o.outfitAssignments||{}).some(task=>task.employee===employee.id||task.responsibleTailor===employee.id))&&o.status!=='Delivered'))fail('Reassign this user’s open orders before changing their role or store',409);
      const salary=salarySettings({...employee,role},body,db,user);
      Object.assign(employee,{name,phone,role,store,username},salary);
      if(accessChanged||usernameChanged)revokeAccountSessions(employee.id);
      broadcast();return send(200,clean(employee));
    }
    if(url.pathname==='/api/employees/reset-password'&&req.method==='POST'){
      if(user.role!=='Owner')fail('Owner access required',403);
      const employee=db.employees.find(e=>e.id===body.id&&!e.deletedAt&&e.role!=='Developer');if(!employee)fail('User not found',404);
      if(!employee.phone)fail('Save this user’s WhatsApp number first');
      return send(200,await resetPassword({id:employee.id,phone:employee.phone,ip:req.socket.remoteAddress}));
    }
    if (url.pathname === '/api/employees/delete') {
      if (user.role !== 'Owner') fail('Owner access required',403);
      const employee=db.employees.find(e=>e.id===body.id&&!e.deletedAt&&e.role!=='Developer');
      if(!employee)fail('User not found',404);
      if(employee.role==='Owner')fail('The owner account cannot be deleted',409);
      if(db.orders.some(o=>(o.tailor===employee.id||o.responsibleTailor===employee.id||Object.values(o.outfitAssignments||{}).some(task=>task.employee===employee.id||task.responsibleTailor===employee.id))&&o.status!=='Delivered'))fail('Reassign this user’s open orders before deleting them',409);
      employee.deletedAt=new Date().toISOString();
      for(const [token,account] of sessions)if(account.id===employee.id)sessions.delete(token);
      for(const client of streams)if(client.user.id===employee.id){client.res.end();streams.delete(client)}
      broadcast();return send(200,{ok:true});
    }
    if (url.pathname === '/api/stores/delete') {
      if(user.role!=='Owner')fail('Owner access required',403);
      const store=db.stores.find(s=>s.id===body.id);
      if(!store)fail('Store not found',404);
      if(db.orders.some(o=>o.store===store.id)||(db.expenses||[]).some(r=>r.store===store.id)||(db.purchases||[]).some(r=>r.store===store.id))fail('This store has orders or invoices and cannot be deleted. Its billing history must be retained.',409);
      if(db.employees.some(e=>e.store===store.id&&!e.deletedAt))fail('Delete or move the store’s team members first',409);
      if(store.whatsapp)await whatsapp.stop(store.id,{forget:true});
      db.stores=db.stores.filter(s=>s.id!==store.id);
      db.offers=db.offers.filter(o=>o.store!==store.id);
      broadcast();return send(200,{ok:true});
    }
    if (url.pathname === '/api/employees') {
      if (user.role !== 'Owner') fail('Owner access required', 403);
      if(body.phone&&!registeredPhoneNumber(body.phone))fail('Enter a valid registered WhatsApp number with the correct country code');
      if (!body.name?.trim() || !['Cashier', 'Sales Staff', 'Tailor', 'Karigar'].includes(body.role) || !db.stores.some(s => s.id === body.store) || !(typeof body.pin==='string'&&(/^\d{4,8}$/.test(body.pin)||(body.pin.length>=8&&body.pin.length<=128)))) fail('Name, store, role and a 4–8 digit PIN are required');
      const username=String(body.username||'').trim();
      if(username&&!/^[a-zA-Z0-9._-]{3,50}$/.test(username))fail('User ID must be 3–50 characters using letters, numbers, dots, underscores or hyphens');
      if(username&&db.employees.some(e=>!e.deletedAt&&e.username?.toLowerCase()===username.toLowerCase()))fail('This user ID is already used by an active account. Choose another user ID.',409);
      const employee = {
        username,
        id: crypto.randomUUID(),
        name: body.name,
        role: body.role,
        store: body.store,
        phone:body.phone?registeredPhoneNumber(body.phone):'',
        pinHash: hashPin(body.pin)
      };
      Object.assign(employee,salarySettings(employee,body,db,user));
      employee.username||=employee.id;
      db.employees.push(employee);
      broadcast();
      return send(200, {
        ok: true
      });
    }
    if (url.pathname === '/api/stores') {
      if (user.role !== 'Owner') fail('Owner access required', 403);
      const fields=['name','address','phone','gstin','state','stateCode','upiId','accountName','accountNumber','bankName','ifsc','branch','sac','gstTreatment'];
      const details=Object.fromEntries(fields.map(key=>[key,String(body[key]||'').trim().slice(0,500)]));
      details.gstTreatment||=details.gstin?'regular':'unregistered';
      if(!['regular','composition','unregistered'].includes(details.gstTreatment))fail('Choose a valid GST registration type');
      const eInvoiceRequired=body.eInvoiceRequired==='yes';
      const gstRate=Number(body.gstRate||0);
      if(details.gstTreatment!=='regular'&&gstRate>0)fail('Only a regular GST registered store can collect GST');
      if(!Number.isFinite(gstRate)||gstRate<0||gstRate>100)fail('Enter a valid GST percentage');
      if(details.upiId&&!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(details.upiId))fail('Enter a valid UPI ID');
      if(details.ifsc&&!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(details.ifsc))fail('Enter a valid IFSC code');
      if(body.id){const store=db.stores.find(s=>s.id===body.id);if(!store)fail('Store not found',404);if(!body.name?.trim())fail('Store name is required');Object.assign(store,{...details,gstRate,eInvoiceRequired});broadcast();return send(200,{ok:true})}
if (db.stores.length >= 3) fail('You can have up to 3 stores');
      if (!body.name?.trim()) fail('Store name is required');
      db.stores.push({
        ...details,gstRate,eInvoiceRequired,
        id: crypto.randomUUID()
      });
      broadcast();
      return send(200, {
        ok: true
      });
    }
    if(url.pathname==='/api/offers/delete'){
      if(req.method!=='POST')fail('Method not allowed',405);
      if(!['Owner','Cashier'].includes(user.role))fail('Owner or cashier access required',403);
      const offer=db.offers.find(o=>o.id===body.id);if(!offer)fail('Offer not found',404);
      if(user.role!=='Owner'&&offer.store!==user.store)fail('Access denied',403);
      const messages=(db.messages||[]).filter(m=>m.offerId===offer.id);
      if(messages.some(m=>m.state==='sending'))fail('A message for this offer is being sent. Try deleting it once sending finishes.',409);
      for(const message of messages)if(['queued','waiting_connection','waiting_public_url','failed','awaiting_configuration'].includes(message.state)){
        message.state='cancelled';message.error='Offer deleted. This message will not be sent.';
      }
      db.offers=db.offers.filter(o=>o.id!==offer.id);
      await broadcast();return send(200,{ok:true});
    }
    if (url.pathname === '/api/offers') {
      if (!['Owner', 'Cashier'].includes(user.role)) fail('Owner or cashier access required', 403);
      if (!body.title?.trim() || !body.description?.trim()) fail('Add a title and message');
      const store=user.role==='Owner'?(body.store||'all'):user.store;
      if(user.role!=='Owner'&&body.store&&body.store!==user.store)fail('Access denied',403);
      if(store!=='all'&&!db.stores.some(s=>s.id===store))fail('Select a valid store');
      if(body.until&&(!/^\d{4}-\d{2}-\d{2}$/.test(body.until)||!Number.isFinite(Date.parse(body.until+'T23:59:59+05:30'))))fail('Choose a valid expiry date');
      if(body.image&&(typeof body.image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(body.image)||body.image.length>5600000))fail('Choose a valid offer image under 4 MB');
      if(body.requestId&&(!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId)))fail('Invalid offer request');
      const previous=body.requestId&&db.offers.find(o=>o.requestId===body.requestId&&o.createdBy===user.id);
      if(previous)return send(200,{ok:true,id:previous.id,queued:previous.recipientCount||0});
      const offer={title:body.title.trim().slice(0,200),description:body.description.trim().slice(0,2000),until:body.until||'',image:body.image||'',discount:String(body.discount||'').slice(0,100),store,id:crypto.randomUUID(),created:new Date().toISOString(),createdBy:user.id,requestId:body.requestId};
      const recipients=offerRecipients(db.orders,offer,user);
      offer.recipientCount=recipients.size;db.offers.unshift(offer);
      for(const [to,order] of recipients)queueOffer({offer,store:order.store,to,customer:order.customer,persist:false});
      broadcast();
      return send(200,{ok:true,id:offer.id,queued:recipients.size});
    }
    fail('Not found', 404);
  } catch (e) {
    send(e.status || 500, {
      error: e.status ? e.message : 'Server error'
    });
  }
});
const port = Number(process.env.PORT || 3001);
onWhatsAppChange(broadcast);
recoverQueue();
await flushStorage();
server.listen(port, process.env.HOST||(process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1'), () => {console.log(`Atelier API & production app: http://localhost:${port}`);whatsapp.restore()});
setInterval(()=>{if(!storageError())void flushNotifications()},5000).unref();
setInterval(()=>{for(const client of streams)if(!client.res.destroyed)client.res.write(': heartbeat\n\n')},20000).unref();
let stopping=false;
async function shutdown(){if(stopping)return;stopping=true;for(const stream of streams)stream.res.end();await whatsapp.stopAll();await closeStorage().catch(()=>{});server.close(()=>process.exit(0))}
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);

