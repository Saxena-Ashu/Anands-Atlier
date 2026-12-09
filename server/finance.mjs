import crypto from 'node:crypto';
import {cashbookRows} from '../shared/staff-ledger.mjs';
import {registeredPhoneNumber} from '../shared/phone.mjs';
const categories=['Rent','Utilities','Transport','Maintenance','Staff costs','Other'];
const methods=['CC','Current Account','Online','Cash','UPI','Bank transfer','Card','Other'];
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const text=(value,max=200)=>String(value??'').trim().slice(0,max);
const cents=value=>{
 if(value==null||String(value).trim()==='')fail('Enter a valid amount');
 const n=Number(value);if(!Number.isFinite(n)||n<0||n>999999999.99||Math.abs(n*100-Math.round(n*100))>1e-5)fail('Enter an amount with up to two decimal places');return Math.round(n*100);
};
const date=(value,label)=>{const v=text(value,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v+'T12:00:00Z'))||new Date(v+'T12:00:00Z').toISOString().slice(0,10)!==v)fail('Enter a valid '+label);return v};
export function createFinanceRoutes({db,broadcast}){
 return ({req,url,body,user,send})=>{
  if(!['/api/suppliers','/api/suppliers/delete','/api/expenses','/api/expenses/delete','/api/purchases','/api/purchases/delete','/api/purchases/payment'].includes(url.pathname))return false;
  if(!['Owner','Cashier'].includes(user.role))fail('Owner or cashier access required',403);
  if(url.pathname.startsWith('/api/suppliers')){
   db.suppliers??=[];
   if(req.method==='GET'&&url.pathname==='/api/suppliers'){send(200,db.suppliers.filter(s=>!s.deletedAt&&(user.role==='Owner'||s.store===user.store)));return true}
   if(req.method!=='POST')fail('Method not allowed',405);
   const norm=value=>text(value).replace(/\s+/g,' ').toLowerCase();
   const existing=body.id?db.suppliers.find(s=>s.id===body.id&&!s.deletedAt):null;
   if(body.id&&!existing)fail('Supplier not found',404);
   const store=existing?.store||body.store;
   if(user.role!=='Owner'&&store!==user.store)fail('Access denied',403);
   if(!db.stores.some(s=>s.id===store))fail('Select a store');
   if(existing&&body.store&&body.store!==store)fail('The supplier store cannot be changed');
   if(existing&&Number(body.revision)!==(existing.revision||1))fail('This supplier changed. Reopen it before editing.',409);
   const originalName=existing?.name||text(body.originalName);
   if(!existing&&originalName&&db.suppliers.some(s=>!s.deletedAt&&s.store===store&&norm(s.name)===norm(originalName)))fail('This supplier changed. Reopen the ledger.',409);
   const bills=(db.purchases||[]).filter(b=>!b.deletedAt&&b.store===store&&(existing&&b.supplierId===existing.id||!b.supplierId&&originalName&&norm(b.supplier)===norm(originalName)));
   if(!existing&&originalName&&!bills.length)fail('Supplier not found',404);
   const now=new Date().toISOString();
   if(url.pathname.endsWith('/delete')){
    if(!existing&&!originalName)fail('Select a supplier');
    if(existing)Object.assign(existing,{deletedAt:now,deletedBy:user.id,revision:(existing.revision||1)+1});
    for(const bill of bills)Object.assign(bill,{deletedAt:now,deletedBy:user.id,revision:bill.revision+1});
    broadcast();send(200,{ok:true});return true;
   }
   const name=text(body.name).replace(/\s+/g,' '),phone=body.phone?registeredPhoneNumber(body.phone):'';
   if(!name)fail('Enter a supplier name');if(body.phone&&!phone)fail('Enter a valid supplier phone number with country code');
   if(db.suppliers.some(s=>!s.deletedAt&&s.id!==existing?.id&&s.store===store&&norm(s.name)===norm(name))||(db.purchases||[]).some(b=>!b.deletedAt&&b.store===store&&!bills.includes(b)&&norm(b.supplier)===norm(name)))fail('This supplier already has a ledger in this store',409);
   const fields={name,store,phone:phone?'+'+phone:'',address:text(body.address,500),notes:text(body.notes,1000),updatedAt:now,updatedBy:user.id,revision:(existing?.revision|| (existing?1:0))+1};
   const supplier=existing||{id:crypto.randomUUID(),createdAt:now,createdBy:user.id};
   if(existing)supplier.history=[...(supplier.history||[]),{at:now,by:user.id,previous:structuredClone({...supplier,history:undefined})}];
   Object.assign(supplier,fields);if(!existing)db.suppliers.push(supplier);
   for(const bill of bills){bill.history=[...(bill.history||[]),{at:now,by:user.id,revision:bill.revision,previous:structuredClone({...bill,history:undefined})}];Object.assign(bill,{supplierId:supplier.id,supplier:name,revision:bill.revision+1,updatedAt:now,updatedBy:user.id})}
   broadcast();send(200,supplier);return true;
  }
  const purchase=url.pathname.startsWith('/api/purchases'),key=purchase?'purchases':'expenses';db[key]??=[];
  if(req.method==='GET'&&['/api/expenses','/api/purchases'].includes(url.pathname)){send(200,(purchase?db.purchases:cashbookRows(db)).filter(r=>!r.deletedAt&&(user.role==='Owner'||r.store===user.store)));return true}
  if(req.method!=='POST')fail('Method not allowed',405);
  const existing=body.id?db[key].find(r=>r.id===body.id&&!r.deletedAt):null;
  if(body.id&&!existing)fail('Record not found',404);
  const store=existing?.store||body.store;
  if(user.role!=='Owner'&&store!==user.store)fail('Access denied',403);
  if(!db.stores.some(s=>s.id===store))fail('Select a store');
  const now=new Date().toISOString();
  if(url.pathname.endsWith('/delete')){
   if(!existing)fail('Select a record');
   if(Number(body.revision)!==existing.revision)fail('This record changed. Reopen it before deleting.',409);
   Object.assign(existing,{deletedAt:now,deletedBy:user.id,revision:existing.revision+1});broadcast();send(200,{ok:true});return true;
  }
  if(url.pathname.endsWith('/payment')){
   if(!existing)fail('Select a supplier bill');
   const requestId=text(body.requestId,80);if(!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))fail('Payment reference is missing. Reopen the payment form.');
   if((existing.payments||[]).some(p=>p.requestId===requestId)){send(200,existing);return true}
   const amount=cents(body.amount),paid=Math.round((existing.paid||0)*100),total=Math.round(existing.total*100);
   if(amount<=0||paid+amount>total)fail('Payment must be greater than zero and cannot exceed the remaining balance');
   const paidDate=date(body.date,'payment date');if(paidDate<existing.date||paidDate>today())fail('Payment date must be between the bill date and today');
   if(!methods.includes(body.method))fail('Select a payment method');
   existing.payments??=[];existing.payments.push({id:crypto.randomUUID(),requestId,amount:amount/100,date:paidDate,method:body.method,reference:text(body.reference),at:now,by:user.id});
   existing.paid=(paid+amount)/100;existing.revision++;existing.updatedAt=now;existing.updatedBy=user.id;broadcast();send(200,existing);return true;
  }
  if(existing&&Number(body.revision)!==existing.revision)fail('This record changed. Reopen it before editing.',409);
  if(existing&&body.store!==undefined&&body.store!==store)fail('The store of an existing record cannot be changed');
  const recordDate=date(body.date,purchase?'bill date':'expense date');if(recordDate>today())fail('The record date cannot be in the future');
  let fields;
  if(purchase){
   const profileId=existing?.supplierId||body.supplierId;
   const profile=profileId?db.suppliers?.find(s=>!s.deletedAt&&s.id===profileId&&s.store===store):null;
   if(profileId&&!profile)fail('Select a supplier ledger from this store');
   if(existing?.paid>0&&profile&&existing.supplier.toLowerCase().replace(/\s+/g,' ')!==profile.name.toLowerCase().replace(/\s+/g,' '))fail('A paid supplier bill cannot be moved to a different supplier ledger',409);
   const supplier=profile?.name||text(body.supplier),billNumber=text(body.billNumber,80),phone=body.phone?registeredPhoneNumber(body.phone):'';
   if(!supplier||!billNumber)fail('Enter supplier name and bill number');if(body.phone&&!phone)fail('Enter a valid supplier phone number with country code');
   if(db.purchases.some(r=>!r.deletedAt&&r.id!==existing?.id&&r.store===store&&r.supplier.toLowerCase().replace(/\s+/g,' ')===supplier.toLowerCase().replace(/\s+/g,' ')&&r.billNumber.toLowerCase()===billNumber.toLowerCase()))fail('This supplier bill is already recorded for this store',409);
   let total=0,items=existing?.items||[];
   if(body.items===undefined){total=cents(body.total);if(total<=0)fail('Enter a total bill amount greater than zero')}
   else{
   if(!Array.isArray(body.items)||body.items.length<1||body.items.length>100)fail('Add at least one supplier item, up to 100');
   items=body.items.map(item=>{
    const description=text(item.description),quantity=Number(item.quantity),rate=cents(item.rate),unit=text(item.unit,20);
    if(!description||!Number.isFinite(quantity)||quantity<=0||quantity>999999||Math.abs(quantity*1000-Math.round(quantity*1000))>1e-5||!['Metres','Pieces','Sets','Rolls','Other'].includes(unit))fail('Enter item description, unit and a valid quantity with up to three decimal places');
    const amount=Math.round(quantity*rate);if(!Number.isSafeInteger(amount)||amount<=0)fail('Each supplier item must have a positive amount');total+=amount;
    return {description,quantity,unit,rate:rate/100,amount:amount/100};
   });
   }
   if(total>99999999999||total<Math.round((existing?.paid||0)*100))fail('Bill total must cover recorded payments and stay within the supported amount');
   if((existing?.payments||[]).some(p=>p.date<recordDate))fail('Bill date cannot be after an already recorded payment');
   const due=body.due?date(body.due,'payment due date'):'';if(due&&due<recordDate)fail('Payment due date cannot be before bill date');
   fields={supplier,...(profile?{supplierId:profile.id}:{}),billNumber,phone:phone||(profile?.phone?.replace(/\D/g,'')||''),items,total:total/100,due,notes:text(body.notes,1000)};
   if(!existing)Object.assign(fields,{paid:0,payments:[]});
  }else{
   const title=text(body.title),amount=cents(body.amount);if(!title||amount<=0)fail('Enter an expense description and amount greater than zero');
   if(!categories.includes(body.category)||!methods.includes(body.method))fail('Select an expense category and payment method');
   const direction=body.direction??existing?.direction??'out';if(!['in','out'].includes(direction))fail('Select Payment In or Payment Out');
   fields={direction,title,amount:amount/100,category:body.category,method:body.method,payee:text(body.payee),reference:text(body.reference),notes:text(body.notes,1000)};
  }
  const record={...existing,...fields,store,date:recordDate,updatedAt:now,updatedBy:user.id,revision:(existing?.revision||0)+1};
  if(!existing)Object.assign(record,{id:crypto.randomUUID(),createdAt:now,createdBy:user.id});
  if(existing){record.history=[...(existing.history||[]),{revision:existing.revision,at:now,by:user.id,previous:structuredClone({...existing,history:undefined})}];Object.assign(existing,record)}else db[key].unshift(record);
  broadcast();send(200,record);return true;
 };
}
