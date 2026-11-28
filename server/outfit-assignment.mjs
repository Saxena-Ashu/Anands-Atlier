import {outfitProgress,updateOutfitProgress} from '../shared/outfit-progress.mjs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export function assignmentFor(order,itemId){return order.outfitAssignments?.[itemId]||{employee:order.tailor||'',responsibleTailor:order.responsibleTailor||null};}
export function seesOutfit(user,order,itemId){const task=assignmentFor(order,itemId);return task.employee===user.id||(user.role==='Tailor'&&task.responsibleTailor===user.id);}
export function hasAssignedWork(user,order){return outfitProgress(order).some(item=>seesOutfit(user,order,item.id));}
export function assignOutfit(order,body,user,employees){
 if(!['Owner','Cashier','Tailor'].includes(user.role))fail('Assignment access denied',403);
 if(user.role!=='Owner'&&order.store!==user.store)fail('Access denied',403);
 if(!order.invoice)fail('Generate the final bill before assigning outfits',409);
 if(order.status==='Delivered')fail('Delivered work cannot be reassigned',409);
 if(Object.keys(body).some(key=>!['id','action','itemId','employee','fee'].includes(key)))fail('Only outfit assignment and work price can be changed here');
 const items=outfitProgress(order),item=items.find(item=>item.id===body.itemId);
 if(!item)fail('Outfit not found');
 if(item.status==='Delivered')fail('Delivered outfits cannot be reassigned',409);
 if(user.role==='Tailor'&&!seesOutfit(user,order,item.id))fail('Only your assigned outfits can be delegated',403);
 const worker=employees.find(e=>!e.deletedAt&&e.id===body.employee&&e.store===order.store&&(user.role==='Tailor'?e.role==='Karigar':['Tailor','Karigar'].includes(e.role)));
 if(!worker)fail('Select an eligible craftsperson from this store');
 // Existing whole-order fees must be settled through their existing ledger, not counted twice.
 if((order.karigarPayments||[]).some(p=>!p.itemId&&p.amount>0))fail('Ask the owner to allocate the existing whole-order fee to outfits first. Its total fee and payments will be preserved.',409);
 const at=new Date().toISOString(),previous=assignmentFor(order,item.id);
 const task={employee:worker.id,responsibleTailor:user.role==='Tailor'?user.id:previous.employee===worker.id?previous.responsibleTailor:null,updatedAt:at,assignedBy:user.id};
 if(worker.role==='Karigar'){
  const payment=(order.karigarPayments||[]).find(p=>p.itemId===item.id&&p.employee===worker.id);
  const raw=body.fee??payment?.amount,fee=Number(raw);
  if(raw==null||String(raw).trim()===''||!Number.isFinite(fee)||fee<=0||Math.abs(fee*100-Math.round(fee*100))>1e-7)fail('Enter a karigar work price greater than zero, with up to two decimal places');
  if(fee<(payment?.paid||0))fail('Work price cannot be below payments already recorded');
  task.fee=fee;
  order.karigarPayments??=[];
  const record=payment||{itemId:item.id,description:item.description,employee:worker.id,paid:0,note:'',history:[]};
  if(!payment)order.karigarPayments.push(record);
  if(record.amount!==fee){Object.assign(record,{amount:fee,updatedAt:at,updatedBy:user.id});record.history.push({amount:fee,paid:record.paid,at,by:user.id,event:'Outfit work price set'});}
 }else if(body.fee!==undefined&&String(body.fee).trim()!=='')fail('A work price can only be set for a karigar');
 order.outfitAssignments=Object.fromEntries(items.map(piece=>[piece.id,order.outfitAssignments?.[piece.id]||{employee:order.tailor||'',responsibleTailor:order.responsibleTailor||null}]));
 order.outfitAssignments[item.id]=task;
 order.history.push({status:`${item.description} · assignment updated`,at});
 return task;
}
export function splitWorkFee(order,body,user){
 if(user.role!=='Owner')fail('Only the owner can allocate an existing work fee',403);
 const previous=(order.karigarPayments||[]).find(p=>!p.itemId&&p.employee===body.employee&&p.amount>0);
 if(!previous)fail('Existing whole-order work fee not found',404);
 const items=outfitProgress(order);
 if(!Array.isArray(body.allocations)||body.allocations.length!==items.length)fail('Allocate the fee and payments across every outfit');
 const ids=new Set(),allocations=body.allocations.map(row=>{
  if(!items.some(item=>item.id===row.itemId)||ids.has(row.itemId))fail('Choose every outfit once');ids.add(row.itemId);
  const amount=Number(row.amount),paid=Number(row.paid);
  if(row.amount===''||row.paid===''||!Number.isFinite(amount)||!Number.isFinite(paid)||amount<0||paid<0||paid>amount||Math.abs(amount*100-Math.round(amount*100))>1e-7||Math.abs(paid*100-Math.round(paid*100))>1e-7)fail('Enter valid outfit fees and payments, with up to two decimal places');
  return {itemId:row.itemId,amount,paid};
 });
 if(allocations.reduce((n,p)=>n+Math.round(p.amount*100),0)!==Math.round(previous.amount*100)||allocations.reduce((n,p)=>n+Math.round(p.paid*100),0)!==Math.round((previous.paid||0)*100))fail('Allocated fees and payments must match the existing totals exactly');
 if((order.karigarPayments||[]).some(p=>p.itemId&&p.employee===body.employee))fail('This craftsperson already has outfit fees; review their existing records first',409);
 const at=new Date().toISOString();
 order.wholeOrderWorkFeeArchive??=[];order.wholeOrderWorkFeeArchive.push({...structuredClone(previous),allocatedAt:at,allocatedBy:user.id});
 order.karigarPayments=order.karigarPayments.filter(p=>p!==previous);
 order.outfitAssignments=Object.fromEntries(items.map(item=>[item.id,order.outfitAssignments?.[item.id]||{employee:order.tailor||'',responsibleTailor:order.responsibleTailor||null}]));
 for(const row of allocations){
  const item=items.find(item=>item.id===row.itemId);
  order.karigarPayments.push({...row,description:item.description,employee:body.employee,note:previous.note||'',updatedAt:at,updatedBy:user.id,history:[{amount:row.amount,paid:row.paid,at,by:user.id,event:'Allocated from existing whole-order work fee'}]});
  if(order.outfitAssignments[row.itemId].employee===body.employee)order.outfitAssignments[row.itemId].fee=row.amount;
 }
}
export function saveOutfitWork(order,body,user,employees){
 if(!['Owner','Cashier','Tailor','Karigar'].includes(user.role))fail('Access denied',403);
 if(user.role!=='Owner'&&order.store!==user.store)fail('Access denied',403);
 if(!order.invoice)fail('Generate the final bill before assigning outfits',409);
 if(Object.keys(body).some(key=>!['id','action','rows','assignAll'].includes(key)))fail('Only outfit assignments and progress can be saved here');
 const items=outfitProgress(order),seen=new Set(),craft=['Tailor','Karigar'].includes(user.role);
 if(!Array.isArray(body.rows)||!body.rows.length||body.rows.length>items.length)fail('Choose the outfits to update');
 for(const row of body.rows){
  if(!row||Object.keys(row).some(key=>!['itemId','employee','status','fee'].includes(key)))fail('Invalid outfit update');
  const item=items.find(item=>item.id===row.itemId);
  if(!item||seen.has(row.itemId))fail('Choose each outfit only once');seen.add(row.itemId);
  if(craft&&!seesOutfit(user,order,item.id))fail('Only your assigned outfits can be updated',403);
 }
 if(body.assignAll){
  const editable=items.filter(item=>item.status!=='Delivered'&&(!craft||seesOutfit(user,order,item.id)));
  const employee=body.rows[0].employee;
  if(!employee||editable.some(item=>!seen.has(item.id))||body.rows.some(row=>row.employee!==employee))fail('Choose one craftsperson for all outfits');
 }
 for(const row of body.rows){
  const item=outfitProgress(order).find(item=>item.id===row.itemId),current=assignmentFor(order,item.id);
  const employee=row.employee||'';
  const worker=employees.find(e=>e.id===employee&&!e.deletedAt);
  const currentFee=current.fee??(order.karigarPayments||[]).find(p=>p.itemId===item.id&&p.employee===employee)?.amount;
  const feeChanged=row.fee!==undefined&&(String(row.fee).trim()===''||!Number.isFinite(Number(row.fee))||Number(row.fee)!==currentFee);
  if(item.status==='Delivered'){
   if(employee!==current.employee||row.status!==item.status||feeChanged)fail('Delivered outfits cannot be changed',409);
   continue;
  }
  if(employee!==current.employee||feeChanged){
   if(!employee)fail('Select a craftsperson');
   assignOutfit(order,{id:order.id,action:'assignOutfit',itemId:item.id,employee,...(row.fee!==undefined?{fee:row.fee}:{})},user,employees);
  }else if(employee&&(!worker||worker.store!==order.store||!['Tailor','Karigar'].includes(worker.role)))fail('Select an eligible craftsperson from this store');
  const updated=outfitProgress(order).find(piece=>piece.id===item.id);
  if(row.status!==updated.status){
   if(!employee)fail('Assign this outfit before updating its progress');
   if(!['Cutting','In stitching','Ready for trial','Ready for delivery','Delivered'].includes(row.status))fail('Invalid outfit status');
   if(craft&&row.status==='Delivered')fail('Only the owner or cashier can mark delivery',403);
   updateOutfitProgress(order,item.id,row.status,user.id);
   order.history.push({status:`${item.description} · ${row.status}`,at:new Date().toISOString()});
  }
 }
}
