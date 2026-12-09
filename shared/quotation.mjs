import {validateMeasurements} from './measurements.mjs';
import {gstinPattern} from './invoice-validation.mjs';
export function indiaDate(date=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const get=type=>parts.find(p=>p.type===type).value;return `${get('year')}-${get('month')}-${get('day')}`;
}
const fail=message=>{throw Object.assign(Error(message),{status:400})};
function realDate(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value}
export function validateOutfitItems(items){
 if(!Array.isArray(items)||!items.length||items.length>50)fail('Add between 1 and 50 outfit items.');
 let total=0;const ids=new Set();
 const outfitItems=items.map((item,index)=>{
  if(!item||typeof item!=='object')fail(`Check outfit item ${index+1}.`);
  const id=item.id===undefined?crypto.randomUUID():item.id;
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||ids.has(id))fail('Each outfit item must have a unique valid identifier.');ids.add(id);
  const description=String(item.description||'').trim(),quantity=Number(item.quantity),rate=Number(item.rate),cents=Math.round(rate*100);
  if(!description||description.length>200)fail(`Enter an outfit name of up to 200 characters for item ${index+1}.`);
  if(!Number.isInteger(quantity)||quantity<1||quantity>9999)fail(`Enter a whole quantity between 1 and 9999 for item ${index+1}.`);
  if(item.rate===''||item.rate==null||!Number.isFinite(rate)||rate<0||!Number.isSafeInteger(cents)||Math.abs(rate*100-cents)>0.00001)fail(`Enter a valid price with up to two decimal places for item ${index+1}.`);
  const line=quantity*cents;if(!Number.isSafeInteger(line)||!Number.isSafeInteger(total+line))fail('The quotation amount is too large.');total+=line;
  return {id,description,quantity,rate:cents/100,amount:line/100,measurementCategory:['shirts','pants','other'].includes(item.measurementCategory)?item.measurementCategory:undefined,...validateMeasurements(item.measurements===undefined?{}:item.measurements,item.measurementUnit??'in')};
 });
 if(total<=0)fail('The quotation total must be greater than zero.');
 return {outfitItems,amount:total/100,garment:outfitItems.map(i=>i.description+(i.quantity>1?` × ${i.quantity}`:'')).join(', ').slice(0,500)};
}
export function validateQuotationDetails(body,previous){
 const orderDate=body.orderDate===undefined?(previous?.orderDate||previous?.created?.slice(0,10)||indiaDate()):body.orderDate,trialDate=body.trialDate===undefined?(previous?.trialDate||''):body.trialDate,due=body.due;
 if(!realDate(orderDate)||!realDate(due)||(trialDate!==''&&!realDate(trialDate)))fail('Enter valid order, trial and delivery dates.');
 if(body.orderDate&&due<orderDate)fail('Delivery date cannot be before the order date.');
 if(trialDate&&(trialDate<orderDate||trialDate>due))fail('Trial date must be on or after the order date and on or before delivery.');
 const items=body.outfitItems===undefined?[{description:body.garment,quantity:1,rate:body.amount}]:body.outfitItems;
 const customerGstin=String(body.customerGstin===undefined?(previous?.customerGstin||''):(body.customerGstin||'')).trim().toUpperCase();
 if(customerGstin&&!gstinPattern.test(customerGstin))fail('Enter a valid 15-character customer GSTIN, or turn off the customer GSTIN option.');
 return {...validateOutfitItems(items),orderDate,trialDate,due,customerGstin};
}
export function invoiceOutfitItems(order,sac=''){
 const source=order.outfitItems?.length?order.outfitItems:[{description:order.garment,quantity:1,rate:order.amount,amount:order.amount}];
 const items=source.map(item=>({description:item.description,detail:order.fabric||'',hsn:sac,quantity:item.quantity,unit:'piece',rate:item.rate,amount:item.amount}));
 const quotedCents=items.reduce((n,item)=>n+Math.round(item.amount*100),0),difference=Math.round(order.amount*100)-quotedCents;
 if(difference)items.push({description:'Final price adjustment',detail:'Adjustment agreed when finalising the quotation',hsn:sac,quantity:1,unit:'service',rate:difference/100,amount:difference/100});
 return items;
}
