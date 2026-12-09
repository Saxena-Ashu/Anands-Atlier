export const productionStages=['Awaiting approval','Awaiting assignment','Cutting','In stitching','Ready for trial','Ready for delivery','Delivered'];
export function outfitProgress(order){
 const items=order.outfitItems?.length?order.outfitItems:[{id:'legacy',description:order.garment,quantity:1}];
 return items.flatMap((item,index)=>Array.from({length:item.quantity||1},(_,piece)=>{
 const id=(item.id||`legacy-${index}`)+((item.quantity||1)>1?`__piece${piece+1}`:'');
 const history=(order.outfitProgress?.[id]?.history||order.history||[]).filter(event=>productionStages.includes(event.status)&&event.at).map(({status,at})=>({status,at}));
 if(!history.some(event=>event.status==='Awaiting approval')&&order.created)history.unshift({status:'Awaiting approval',at:order.created});
 return {id,history,description:item.description+((item.quantity||1)>1?` · Piece ${piece+1} of ${item.quantity}`:''),quantity:1,status:order.outfitProgress?.[id]?.status||order.status};
 }));
}
export function updateOutfitProgress(order,itemId,status,by){
 const items=outfitProgress(order);
 if(!items.some(item=>item.id===itemId))throw Object.assign(Error('Outfit not found'),{status:400});
 if(!productionStages.slice(2).includes(status))throw Object.assign(Error('Invalid outfit status'),{status:400});
 const at=new Date().toISOString();
 order.outfitProgress=Object.fromEntries(items.map(item=>[item.id,order.outfitProgress?.[item.id]||{status:item.status,history:item.history}]));
 const item=order.outfitProgress[itemId];
 if(item.status===status)return;
 item.status=status;item.history=[...(item.history||[]),{status,at,by}];
 order.status=productionStages[Math.min(...items.map(item=>productionStages.indexOf(order.outfitProgress[item.id].status)))];
}
export function setAllOutfitProgress(order,status,by){
 const at=new Date().toISOString();
 order.outfitProgress=Object.fromEntries(outfitProgress(order).map(item=>[item.id,{status,history:[...item.history,...(item.history.at(-1)?.status===status?[]:[{status,at,by}])]}]));
}

export const customerStages=['Order received',...productionStages.slice(2)];
export const customerStatus=status=>['Awaiting approval','Awaiting assignment'].includes(status)?'Order received':status;
export function customerHistory(history=[]){
 return history.filter(event=>productionStages.includes(event.status)&&event.status!=='Awaiting assignment').map(({status,at})=>({status:customerStatus(status),at}));
}
export function customerOutfits(order){
 return outfitProgress(order).map(item=>({...item,status:customerStatus(item.status),history:customerHistory(item.history)}));
}

export const isOrderClosed=order=>Boolean(order.invoice)&&order.status==='Delivered'&&Math.round(Number(order.paid||0)*100)>=Math.round(Number(order.amount||order.invoice.total||0)*100);
