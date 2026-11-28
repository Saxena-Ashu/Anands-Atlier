import {storeInvoiceIssues} from '../shared/invoice-validation.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { inrWords, inclusiveTax, createInvoice } from '../server/invoices.mjs';
test('Invoice amount in words handles rupees, paise and Indian numbering',()=>{
  assert.equal(inrWords(5500),'Rupees Five Thousand Five Hundred Only');
  assert.equal(inrWords(123456.78),'Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six and Seventy Eight Paise Only');
  assert.equal(inrWords(0),'Rupees Zero Only');
  assert.equal(inrWords(12.995),'Rupees Thirteen Only');
});

test('Inclusive GST is extracted from the final price and preserves payment and store details',()=>{
  const tax=inclusiveTax(500,18);
  assert.equal(tax.taxable,423.73);
  assert.equal(tax.totalTax,76.27);
  assert.equal(Math.round((tax.taxable+tax.totalTax)*100),50000);
  const order={id:'TEST',amount:500,paid:100,customer:'Test',garment:'Suit',tracking:'TEST',due:'2026-12-01'};
  const store={name:'Test store',address:'Store address',gstTreatment:'regular',gstin:'27ABCDE1234F1Z5',state:'Maharashtra',stateCode:'27',sac:'9988',gstRate:18,upiId:'test@bank',accountName:'Test Atelier',accountNumber:'000123',ifsc:'TEST0000123'};
  const invoice=createInvoice(order,store,'Owner',{});
  assert.equal(invoice.total,500);
  assert.equal(invoice.balance,400);
  assert.equal(invoice.seller.store,'Test store');
  assert.equal(invoice.payment.accountNumber,'000123');
  assert.equal(new URL(invoice.upi).searchParams.get('am'),'400.00');
  assert.equal(new URL(invoice.upi).searchParams.get('pa'),'test@bank');
  assert.ok(invoice.paymentQrUrl.includes(order.invoiceToken));
  order.paid=500;
  const updated=createInvoice(order,{...store,upiId:'changed@bank'},'Owner',{});
  assert.equal(updated.payment.upiId,'test@bank');
  assert.equal(updated.balance,0);
  assert.equal(new URL(updated.upi).searchParams.has('am'),false);
});

test('GST invoices validate registration, select IGST and keep financial-year numbering',()=>{
  const order={id:'TEST',amount:500,paid:0,customer:'Test',garment:'Suit',due:'2026-12-01',supplyState:'Delhi',supplyStateCode:'07'};
  const store={name:'Test',address:'Address',gstTreatment:'regular',gstRate:18,gstin:'27ABCDE1234F1Z5',state:'Maharashtra',stateCode:'27',sac:'9988'};
  const database={};
  assert.throws(()=>createInvoice({...order},{...store,sac:''},'Owner',database),/HSN/);
  assert.deepEqual(database.invoiceSequences,{});
  const invoice=createInvoice({...order},store,'Owner',database);
  assert.equal(invoice.title,'TAX INVOICE');
  assert.equal(invoice.taxBreakdown[0].name,'IGST');
  assert.equal(invoice.taxBreakdown[0].amount,76.27);
  assert.match(invoice.number,/^AA\/\d{2}-\d{2}\/00001$/);
  assert.ok(invoice.number.length<=16);
  assert.throws(()=>createInvoice({...order},{...store,eInvoiceRequired:true},'Owner',database),/IRP/);
  assert.throws(()=>createInvoice({...order,amount:50000},store,'Owner',database),/billing address/);
  const ordinary=createInvoice({...order},{name:'Test',gstTreatment:'unregistered',gstRate:18},'Owner',{});
  assert.equal(ordinary.title,'INVOICE');assert.equal(ordinary.tax.totalTax,0);
  const composition=createInvoice({...order},{...store,gstTreatment:'composition'},'Owner',{});
  assert.equal(composition.title,'BILL OF SUPPLY');assert.equal(composition.tax.totalTax,0);
});

test('Incomplete issuing store settings identify supplier fields separately from buyer details',()=>{
 const store={name:'Main Store',address:'Test address',gstTreatment:'regular',gstin:'',state:'Uttar Pradesh',stateCode:'243122',sac:''};
 assert.deepEqual(storeInvoiceIssues(store).map(i=>i.field),['gstin','stateCode','sac']);
 const order={id:'TEST',amount:500,paid:0,customer:'Test',garment:'Suit',supplyState:'Uttar Pradesh',supplyStateCode:'09'};
 assert.throws(()=>createInvoice(order,store,'Owner',{}),/issuing store Main Store/);
 assert.deepEqual(storeInvoiceIssues({...store,gstTreatment:'unregistered'}),[]);
 assert.deepEqual(storeInvoiceIssues({...store,gstin:'09ABCDE1234F1Z5',stateCode:'09',sac:'9988'}),[]);
 assert.ok(storeInvoiceIssues({...store,gstin:'27ABCDE1234F1Z5',stateCode:'09',sac:'9988'}).some(i=>i.field==='stateCode'));
});
