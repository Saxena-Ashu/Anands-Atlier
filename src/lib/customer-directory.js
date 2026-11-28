const digits=value=>String(value||'').replace(/\D/g,'');
export function customerDirectory(orders,store){
 const records=new Map();
 const sorted=orders.filter(order=>!order.deletedAt&&(!store||store==='all'||order.store===store)).slice().sort((a,b)=>Date.parse(b.measurementsUpdatedAt||b.invoice?.updatedAt||b.created||0)-Date.parse(a.measurementsUpdatedAt||a.invoice?.updatedAt||a.created||0));
 for(const order of sorted){
  const name=String(order.customer||order.invoice?.customer?.name||'').trim(),phone=String(order.phone||order.invoice?.customer?.phone||'').trim();
  if(!name)continue;
  const key=(digits(phone)||order.id)+'|'+name.toLocaleLowerCase();
  const address=order.customerAddress||order.invoice?.customer?.address||'',gstin=order.customerGstin||order.invoice?.customer?.gstin||'';
  let customer=records.get(key);
  if(!customer){customer={id:key,name,phone,address,gstin,store:order.store,lastOrder:order.id,lastSeen:order.created,activeOrders:0,orders:0,stores:[],measurementProfiles:[]};records.set(key,customer)}
  if(!customer.address&&address)customer.address=address;if(!customer.gstin&&gstin)customer.gstin=gstin;
  if(!customer.stores.includes(order.store))customer.stores.push(order.store);
  const outfits=order.outfitItems?.length?order.outfitItems:[{description:order.garment,measurements:order.measurements,measurementUnit:order.measurementUnit}];
  for(const item of outfits){const measurements=item.measurements&&Object.keys(item.measurements).length?item.measurements:outfits.length===1?order.measurements:null;const description=String(item.description||'').trim();if(description&&measurements&&Object.keys(measurements).length&&!customer.measurementProfiles.some(p=>garmentKey(p.description)===garmentKey(description)))customer.measurementProfiles.push({description,measurements:{...measurements},measurementUnit:item.measurementUnit||order.measurementUnit||'in',savedAt:order.measurementsUpdatedAt||order.created,orderId:order.id})}
  customer.orders++;if(order.status!=='Delivered')customer.activeOrders++;
 }
 return [...records.values()];
}
export function customerMatches(customers,query,kind='all'){
 const text=String(query||'').trim().toLocaleLowerCase(),number=digits(text);
 if(!text)return customers;
 return customers.filter(customer=>{
  if(kind==='phone')return number&&digits(customer.phone).includes(number);
  if(kind==='name')return customer.name.toLocaleLowerCase().includes(text);
  if(kind==='address')return customer.address.toLocaleLowerCase().includes(text);
  return [customer.name,customer.phone,customer.address,...(customer.storeNames||[])].join(' ').toLocaleLowerCase().includes(text)||(number&&digits(customer.phone).includes(number));
 });
}

const garmentKey=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
export function customerMeasurements(customer,description){return customer?.measurementProfiles?.find(profile=>garmentKey(profile.description)===garmentKey(description))}
export function applyCustomerMeasurements(items,customer){
 const profiles=customer?.measurementProfiles||[];
 if(items.every(item=>!item.description.trim())&&profiles.length)return profiles.slice(0,50).map(profile=>({id:crypto.randomUUID(),description:profile.description,quantity:1,rate:0,measurements:{...profile.measurements},measurementUnit:profile.measurementUnit}));
 return items.map(item=>{const saved=customerMeasurements(customer,item.description);return saved?{...item,measurements:{...saved.measurements},measurementUnit:saved.measurementUnit}:{...item,measurements:{},measurementUnit:'in'}});
}
