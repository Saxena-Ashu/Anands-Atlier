import { whatsappNumber } from './whatsapp/number.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { db, save } from './database.mjs';
import { createInvoice } from './invoices.mjs';
import { hashPin, verifyPin } from './auth.mjs';
import { queueNotification, queueOffer, flushNotifications, sendNotificationNow, whatsapp, onWhatsAppChange, recoverQueue, publicAppUrl } from './notifications.mjs';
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
const view = u => ({
  ...db,
  integrations:{publicAppUrl:publicAppUrl(),whatsapp:db.stores.filter(s=>u.role==='Owner'||s.id===u.store).map(s=>whatsapp.snapshot(s.id))},
  messages:['Owner','Manager'].includes(u.role)?(db.messages||[]).filter(m=>u.role==='Owner'||m.store===u.store).map(({id,store,orderId,offerId,event,state,created,acceptedAt,error})=>({id,store,orderId,offerId,event,state,created,acceptedAt,error})):[],
  activity: db.activity.filter(a => u.role === 'Owner' || a.store === u.store),
  offers: db.offers.filter(o => u.role === 'Owner' || o.store === u.store),
  attendance: ['Owner','Manager'].includes(u.role) ? (db.attendance||[]).filter(record=>u.role==='Owner'||record.store===u.store) : [],
  employees: db.employees.filter(e => u.role === 'Owner' || e.store === u.store).map(clean),
  stores: db.stores.filter(s => u.role === 'Owner' || s.id === u.store),
  orders: db.orders.filter(o => (u.role === 'Owner' || o.store === u.store) && (u.role !== 'Tailor' || o.tailor === u.id))
});
function broadcast() {
  save();
  for (const client of streams) client.res.write(`data: ${JSON.stringify(view(client.user))}\n\n`);
}
function fail(msg, status = 400) {
  throw Object.assign(new Error(msg), {
    status
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const send = (s, data) => {
    res.writeHead(s, {
      'Content-Type': 'application/json', 'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(data));
  };
  let user = sessions.get((req.headers.cookie || '').match(/atelier=([^;]+)/)?.[1]);
  try {
    if (url.pathname === '/api/events') {
      if (!user) return send(401, {
        error: 'Please sign in'
      });
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      });
      res.write(`data: ${JSON.stringify(view(user))}\n\n`);
      const c = {
        res,
        user
      };
      streams.add(c);
      req.on('close', () => streams.delete(c));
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
        if (raw.length > 7000000) fail('File is too large', 413);
      }
      body = JSON.parse(raw || '{}');
    }
    if (url.pathname === '/api/login') {
      const e = db.employees.find(e => e.id === body.id);
      if (!e || !verifyPin(body.pin, e.pinHash)) fail('Incorrect PIN', 401);
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, e);
      res.setHeader('Set-Cookie', `atelier=${token}; HttpOnly; SameSite=Strict; Path=/`);
      return send(200, clean(e));
    }
    if (url.pathname === '/api/team') return send(200, db.employees.map(e => ({
      id: e.id,
      name: e.name,
      role: e.role
    })));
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
        status: o.status,
        due: o.due,
        history: o.history,
        store: db.stores.find(s => s.id === o.store)?.name
      });
    }
    if (url.pathname === '/api/reference') {
      const o = db.orders.find(o => o.uploadToken === (body.token || url.searchParams.get('token')));
      if (!o) fail('This link is invalid.', 404);
      if (o.status === 'Delivered' || Date.now() - new Date(o.created).getTime() > 7 * 86400000) fail('This upload link has expired.');
      if (req.method === 'POST') {
        const suggestion=typeof body.suggestion==='string'?body.suggestion.trim():'';
        const images=Array.isArray(body.images)?body.images:body.image?[body.image]:[];
        if(!images.length&&!suggestion)fail('Please add a reference image or a suggestion');
        if(suggestion.length>2000)fail('Keep suggestions within 2,000 characters');
        if(images.some(image=>typeof image!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(image)||image.length>5600000))fail('Choose JPG, PNG or WebP images under 4 MB');
        if(o.references.length+images.length>5)fail('Maximum 5 reference images per quotation');
        const submittedAt=new Date().toISOString();
        o.references.push(...images);
        o.referenceSubmissions??=[];
        o.referenceSubmissions.push({id:crypto.randomUUID(),images,suggestion,submittedAt});
        db.activity.unshift({store:o.store,text:o.customer+' · reference designs / suggestions submitted',at:submittedAt});
        broadcast();
      }
      return send(200, {garment:o.garment,count:o.references.length,store:db.stores.find(s=>s.id===o.store)?.name,expiresAt:new Date(new Date(o.created).getTime()+7*86400000).toISOString()});
    }
    if (!user && url.pathname === '/api/me') return send(200, null);
    if (!user) return send(401, { error: 'Please sign in' });
    if(url.pathname==='/api/whatsapp'){
      const id=body.store||url.searchParams.get('store');
      if(!['Owner','Manager'].includes(user.role)||(user.role==='Manager'&&user.store!==id))fail('Store manager access required',403);
      if(!db.stores.some(s=>s.id===id))fail('Store not found',404);
      if(req.method==='GET')return send(200,whatsapp.snapshot(id,true));
      if(req.method!=='POST')fail('Method not allowed',405);
      if(body.action==='connect')return send(200,await whatsapp.start(id));
      if(body.action==='disconnect')return send(200,await whatsapp.stop(id,{forget:true}));
      fail('Choose a WhatsApp connection action');
    }
    if(url.pathname==='/api/whatsapp/send'&&req.method==='POST'){
      let message;
      if(body.offerId){
        const offer=db.offers.find(o=>o.id===body.offerId),store=body.store,to=whatsappNumber(body.phone);
        if(!['Owner','Manager'].includes(user.role)||(user.role==='Manager'&&user.store!==store))fail('Store manager access required',403);
        if(!offer||(offer.store!=='all'&&offer.store!==store))fail('Offer not found for this store',404);
        const customer=db.orders.find(o=>o.store===store&&o.phone&&whatsappNumber(o.phone)===to);
        if(!customer)fail('Select a customer from this store');
        message=queueOffer({offer,store,to,customer:customer.customer});
      }else{
        const order=db.orders.find(o=>o.id===body.orderId);
        if(!order)fail('Order not found',404);
        if(user.role!=='Owner'&&order.store!==user.store)fail('Access denied',403);
        const events={reference:'Design references requested',bill:'Bill finalised',reminder:'Payment reminder',update:'Order updated'};
        if(!events[body.kind])fail('Choose a message type');
        if(user.role==='Employee'&&body.kind!=='reference')fail('Manager access required',403);
        if(user.role==='Tailor'&&(body.kind!=='update'||order.tailor!==user.id))fail('Access denied',403);
        if(['bill','reminder'].includes(body.kind)&&!order.invoice)fail('Generate the invoice first');
        message=queueNotification(order,events[body.kind]);
      }
      if(!message)fail('Add a valid WhatsApp number including country code');
      await sendNotificationNow(message);
      if (message.state !== 'accepted') fail(message.error || 'This message is already being sent.', 409);
      return send(200,{id:message.id,state:message.state});
    }
    if (url.pathname === '/api/me') return send(200, clean(user));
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
      if (!['Owner','Manager'].includes(user.role)||(user.role==='Manager'&&user.store!==store)) fail('Store manager access required',403);
      if (!db.stores.some(item=>item.id===store)) fail('Store not found',404);
      const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
      const parsed=new Date(date+'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||date>today) fail('Choose a valid attendance date');
      if (!entries||typeof entries!=='object'||Array.isArray(entries)) fail('Enter employee attendance');
      const allowed=['','Present','Half day','Absent','Paid leave','Unpaid leave'];
      for (const [employee,status] of Object.entries(entries)) {
        if (!db.employees.some(item=>item.id===employee&&item.store===store&&item.role!=='Owner')||!allowed.includes(status)) fail('Invalid employee or attendance status');
      }
      const records=(db.attendance||[]).filter(record=>!(record.store===store&&record.date===date&&Object.hasOwn(entries,record.employee)));
      for (const [employee,status] of Object.entries(entries)) {
        if (status) records.push({store,date,employee,status,markedBy:user.id,updatedAt:new Date().toISOString()});
      }
      db.attendance=records;
      broadcast();
      return send(200,{ok:true});
    }
    if (url.pathname === '/api/orders') {
      if (!['Owner', 'Manager', 'Employee'].includes(user.role)) fail('Access denied', 403);
      if (!/^\+?[0-9\s-]{10,17}$/.test(body.phone || '')) fail('Enter a valid phone number including country code');
      if (!body.customer?.trim() || !body.garment?.trim() || !body.due) fail('Customer, garment and delivery date are required');
      if (!db.stores.some(s => s.id === body.store)) fail('Choose a store');
      if (user.role !== 'Owner' && body.store !== user.store) fail('Access denied', 403);
      if (!Number.isFinite(Number(body.amount)) || !Number.isFinite(Number(body.paid)) || Number(body.amount) <= 0 || Number(body.paid) < 0 || Number(body.paid) > Number(body.amount)) fail('Check quotation and advance amounts');
      const order = {
        ...body,
        id: `AT-${Math.max(1048, ...db.orders.map(o => Number(o.id.slice(3)))) + 1}`,
        tracking: crypto.randomBytes(8).toString('hex').toUpperCase(),
        status: 'Awaiting approval',
        tailor: '',
        created: new Date().toISOString().slice(0, 10),
        quotationAmount: Number(body.amount),
        amount: Number(body.amount),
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
      if (!['Owner','Manager','Employee'].includes(user.role)||(user.role!=='Owner'&&user.store!==order.store)) fail('Access denied',403);
      const quotation=url.pathname==='/api/quotation/edit';
      if (quotation&&(order.invoice||order.status!=='Awaiting approval')) fail('This quotation is locked because a bill was generated',409);
      const customer=String(body.customer||'').trim();
      const phone=String(body.phone||'').replace(/[^+\d]/g,'');
      if (!customer||!/^\+?\d{10,15}$/.test(phone)) fail('Enter a customer name and a valid international WhatsApp number');
      const customerAddress=String(body.customerAddress||'').trim().slice(0,500);
      if (quotation) {
        const amount=Number(body.amount),paid=Number(body.paid);
        if (!body.garment?.trim()||!body.fabric?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(body.due)||!Number.isFinite(amount)||!Number.isFinite(paid)||amount<=0||paid<0||paid>amount) fail('Check garment, fabric, delivery date and amounts');
        Object.assign(order,{customer,phone,customerAddress,garment:body.garment.trim(),fabric:body.fabric.trim(),due:body.due,notes:String(body.notes||''),measurements:body.measurements,amount,paid,quotationAmount:amount});
      } else {
        const previousPhone=(order.phone||'').replace(/\D/g,'');
        for (const record of db.orders) {
          if (record.store!==order.store) continue;
          if (previousPhone ? (record.phone||'').replace(/\D/g,'')!==previousPhone : record.id!==order.id) continue;
          Object.assign(record,{customer,phone,customerAddress});
        }
      }
      broadcast();
      return send(200,order);
    }
    if(url.pathname==='/api/whatsapp/retry'){
      const message=(db.messages||[]).find(m=>m.id===body.id);
      if(!message)fail('Message not found',404);
      if(!['Owner','Manager'].includes(user.role)||(user.role==='Manager'&&user.store!==message.store))fail('Access denied',403);
      if(message.state!=='failed'||!message.text)fail('Only confirmed failed messages can be retried',409);
      const order=db.orders.find(o=>o.id===message.orderId);
      if(order&&whatsappNumber(order.phone)!==whatsappNumber(message.to))fail('Customer number changed. Send a fresh message from the order.',409);
      if(!whatsappNumber(message.to))fail('Correct the customer number and queue a fresh message',400);
      message.to=whatsappNumber(message.to);
      await sendNotificationNow(message);
      if(message.state!=='accepted')fail(message.error||'This message is already being sent.',409);
      return send(200,{ok:true});
    }
    if (url.pathname === '/api/order') {
      const original = db.orders.find(o => o.id === body.id);
const o=original?structuredClone(original):null;
      if (!o) fail('Order not found', 404);
      if (user.role !== 'Owner' && o.store !== user.store) fail('Access denied', 403);
      const wasPending=o.status==='Awaiting approval';
if (user.role === 'Tailor') {
        if (o.tailor !== user.id || !['Cutting', 'In stitching', 'Ready for trial', 'Ready for delivery'].includes(body.status) || ['Awaiting approval','Delivered'].includes(o.status)) fail('Access denied', 403);
        o.status = body.status;
      } else {
        if (!['Owner', 'Manager'].includes(user.role)) fail('Only a manager can approve and assign work', 403);
        if (body.tailor !== undefined) {
          if (!db.employees.some(e => e.id === body.tailor && e.role === 'Tailor' && e.store === o.store)) fail('Select a tailor from this store');
          o.tailor = body.tailor;
        }
        if (body.status) {
          if (!['Cutting', 'In stitching', 'Ready for trial', 'Ready for delivery', 'Delivered'].includes(body.status)) fail('Invalid status');
          o.status = body.status;
        }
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
      if(['Owner','Manager'].includes(user.role)){
        if(!o.invoice&&typeof body.customerAddress==='string')o.customerAddress=body.customerAddress.trim().slice(0,500);
        if(!o.invoice&&typeof body.invoiceTerms==='string')o.invoiceTerms=body.invoiceTerms.trim().slice(0,1500);
        if(o.status!=='Awaiting approval'){
          if(!o.tailor)fail('Assign a tailor before generating the invoice');
          createInvoice(o,db.stores.find(s=>s.id===o.store),user.name,db);
        }
      }
      const event=wasPending&&o.invoice?'Bill finalised':original.amount!==o.amount||original.paid!==o.paid?'Invoice updated':original.status!==o.status?'Order updated':null;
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
      return send(200, o);
    }
    if (url.pathname === '/api/employees') {
      if (user.role !== 'Owner') fail('Owner access required', 403);
      if (!body.name?.trim() || !['Manager', 'Employee', 'Tailor'].includes(body.role) || !db.stores.some(s => s.id === body.store) || !/^\d{4,8}$/.test(body.pin)) fail('Name, store, role and a 4–8 digit PIN are required');
      const employee = {
        id: crypto.randomUUID(),
        name: body.name,
        role: body.role,
        store: body.store,
        pinHash: hashPin(body.pin)
      };
      db.employees.push(employee);
      broadcast();
      return send(200, {
        ok: true
      });
    }
    if (url.pathname === '/api/stores') {
      if (user.role !== 'Owner') fail('Owner access required', 403);
      if(body.id){const store=db.stores.find(s=>s.id===body.id);if(!store)fail('Store not found',404);if(!body.name?.trim())fail('Store name is required');Object.assign(store,{name:body.name.trim(),address:body.address||''});broadcast();return send(200,{ok:true})}
if (db.stores.length >= 3) fail('You can have up to 3 stores');
      if (!body.name?.trim()) fail('Store name is required');
      db.stores.push({
        ...body,
        id: crypto.randomUUID()
      });
      broadcast();
      return send(200, {
        ok: true
      });
    }
    if (url.pathname === '/api/offers') {
      if (!['Owner', 'Manager'].includes(user.role)) fail('Manager access required', 403);
      if (!body.title?.trim() || !body.description?.trim()) fail('Add a title and message');
      db.offers.unshift({
        ...body,
        store: user.store,
        id: crypto.randomUUID(),
        created: new Date().toISOString()
      });
      broadcast();
      return send(200, {
        ok: true
      });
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
server.listen(port, process.env.HOST||'127.0.0.1', () => {console.log(`Atelier API & production app: http://localhost:${port}`);whatsapp.restore()});
setInterval(flushNotifications,5000).unref();
let stopping=false;
async function shutdown(){if(stopping)return;stopping=true;for(const stream of streams)stream.res.end();await whatsapp.stopAll();server.close(()=>process.exit(0))}
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);

