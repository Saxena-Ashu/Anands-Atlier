import {invoiceOutfitItems} from '../shared/quotation.mjs';
import {storeInvoiceIssues} from '../shared/invoice-validation.mjs';
import crypto from 'node:crypto';
const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
function words(n){if(n<20)return ones[n];if(n<100)return tens[Math.floor(n/10)]+(n%10?' '+ones[n%10]:'');for(const [unit,label] of [[10000000,'Crore'],[100000,'Lakh'],[1000,'Thousand'],[100,'Hundred']])if(n>=unit)return words(Math.floor(n/unit))+' '+label+(n%unit?' '+words(n%unit):'');return ''}
export function inrWords(amount){const paise=Math.round(amount*100),rupees=Math.floor(paise/100);return 'Rupees '+(words(rupees)||'Zero')+(paise%100?' and '+words(paise%100)+' Paise':'')+' Only'}
export function inclusiveTax(total,rate=0){
  const gross=Math.round(Number(total)*100),r=Number(rate)||0;
  const base=Math.round(gross/(1+r/100));
  const tax=gross-base,cgst=Math.floor(tax/2);
  return {rate:r,taxable:base/100,totalTax:tax/100,cgst:cgst/100,sgst:(tax-cgst)/100};
}
export function createInvoice(order, store, approvedBy, database, {revise=false}={}) {
  const now = new Date().toISOString();
  const issued=new Date(now), year=issued.getUTCFullYear()-(issued.getUTCMonth()<3?1:0);
  const fiscalYear=String(year).slice(-2)+'-'+String(year+1).slice(-2);
  database.invoiceSequences ??= {};
  const previous = order.invoice;
  const baseAmount=(!revise?previous?.baseAmount:undefined)??order.billingBaseAmount??order.amount;
  const discount=(!revise?previous?.discount:undefined)??order.discount??{type:'none',value:0,amount:0};
  order.invoiceToken ||= crypto.randomBytes(24).toString('hex');
  const seller=previous?.seller || {name:'Anand’s Atelier',store:store.name,address:store.address||'',phone:store.phone||'',gstin:store.gstin||'',state:store.state||'',stateCode:store.stateCode||''};
  const payment=previous?.payment || {upiId:store.upiId||'',accountName:store.accountName||'',accountNumber:store.accountNumber||'',bankName:store.bankName||'',ifsc:store.ifsc||'',branch:store.branch||''};
  const treatment=previous?.treatment || store.gstTreatment || (store.gstin?'regular':'unregistered');
  const placeOfSupply=previous?.placeOfSupply || {state:order.supplyState||store.state||'',code:order.supplyStateCode||store.stateCode||''};
  if(!previous&&treatment!=='unregistered'){
    const missing=storeInvoiceIssues(store).map(issue=>issue.message);
    if(!placeOfSupply.state||!/^\d{2}$/.test(placeOfSupply.code))missing.push('place of supply and state code');
    if(order.customerGstin&&!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(order.customerGstin))missing.push('valid buyer GSTIN');
    if((order.customerGstin||order.amount>=50000)&&!order.customerAddress?.trim())missing.push('buyer billing address');
    if(missing.length)throw Object.assign(new Error('Complete invoice details for issuing store '+store.name+': '+missing.join(' ')),{status:400});
    if(store.eInvoiceRequired)throw Object.assign(new Error('IRP e-invoice generation is required for this store but is not integrated. Do not issue a GST tax invoice through this app.'),{status:409});
  }
  if(revise&&previous){
    if(order.customerGstin&&!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(order.customerGstin))throw Object.assign(Error('Enter a valid buyer GSTIN'),{status:400});
    if(treatment!=='unregistered'&&(order.customerGstin||order.amount>=50000)&&!order.customerAddress?.trim())throw Object.assign(Error('Enter the buyer billing address'),{status:400});
  }
  const tax=(!revise&&previous?.tax) || inclusiveTax(order.amount,treatment==='regular'?(previous?.tax?.rate??store.gstRate):0);
  const interstate=seller.stateCode!==placeOfSupply.code;
  const taxBreakdown=(!revise&&previous?.taxBreakdown) || (treatment==='regular'?(interstate?[{name:'IGST',rate:tax.rate,amount:tax.totalTax}]:[{name:'CGST',rate:tax.rate/2,amount:tax.cgst},{name:'SGST / UTGST',rate:tax.rate/2,amount:tax.sgst}]):[]);

  if (!previous) database.invoiceSequences[year] = (database.invoiceSequences[year] || 0) + 1;
  const number = previous?.number || `AA/${fiscalYear}/${String(database.invoiceSequences[year]).padStart(5, '0')}`;
  const upi=payment.upiId?'upi://pay?'+new URLSearchParams({pa:payment.upiId,pn:payment.accountName||seller.name,cu:'INR',tn:number,...(order.amount-order.paid>0?{am:((Math.round(order.amount*100)-Math.round(order.paid*100))/100).toFixed(2)}:{})}).toString():'';
  order.invoice = {payment, tax, upi, treatment, placeOfSupply, taxBreakdown, reverseCharge:false, title:treatment==='regular'?'TAX INVOICE':treatment==='composition'?'BILL OF SUPPLY':'INVOICE', paymentQrUrl:upi?'/api/payment-qr?token='+order.invoiceToken:'',

    baseAmount,discount,
    number, issuedAt: previous?.issuedAt || now, updatedAt: now,
    revision: previous ? previous.revision + 1 : 1,
    quotationNumber: order.id, quotationAmount: order.quotationAmount ?? order.amount,
    seller,
    customer: (!revise&&previous?.customer) || { name: order.customer, phone: order.phone || '', address: order.customerAddress || '', gstin:order.customerGstin||'' },
    items: (!revise&&previous?.items) || invoiceOutfitItems({...order,amount:baseAmount},store.sac||''),
    orderDate:(!revise&&previous?.orderDate)||order.orderDate||order.created,trialDate:revise?(order.trialDate||''):(previous?.trialDate||order.trialDate||''),
    currency: 'INR', amountInWords: inrWords(order.amount), subtotal: tax.taxable, total: order.amount,
    paid: order.paid, balance: Math.round((order.amount - order.paid) * 100) / 100,
    dueDate: order.due, deliveryDate: order.due,
    terms: order.invoiceTerms || 'Balance is payable on or before collection. Please quote the invoice number with your payment. Keep this invoice for collection and alterations.',
    approvedBy, tracking: order.tracking
  };
  return order.invoice;
}
