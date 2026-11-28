export const gstinPattern=/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export function storeInvoiceIssues(store){
 if(!store)return [{field:'store',message:'Issuing store was not found.'}];
 const treatment=store.gstTreatment||(store.gstin?'regular':'unregistered');
 if(treatment==='unregistered')return [];
 const issues=[];
 if(!store.address?.trim())issues.push({field:'address',message:'Add the issuing store address.'});
 if(!gstinPattern.test(store.gstin||''))issues.push({field:'gstin',message:'Enter the store’s valid 15-character GSTIN.'});
 if(!store.state?.trim())issues.push({field:'state',message:'Set the store’s state.'});
 if(!/^\d{2}$/.test(store.stateCode||''))issues.push({field:'stateCode',message:'Set the store’s two-digit GST state code, not a six-digit postal PIN.'});
 else if(gstinPattern.test(store.gstin||'')&&store.gstin.slice(0,2)!==store.stateCode)issues.push({field:'stateCode',message:'The store’s state code must match the first two digits of its GSTIN.'});
 if(!/^\d{4,8}$/.test(store.sac||''))issues.push({field:'sac',message:'Enter the applicable 4–8 digit HSN/SAC code for the store’s services.'});
 return issues;
}
