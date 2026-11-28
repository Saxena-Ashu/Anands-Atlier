import test from 'node:test';
import assert from 'node:assert/strict';
import {invoiceDisplayRows,invoiceMarkup} from '../shared/invoice-display.mjs';
import {createInvoice} from '../server/invoices.mjs';
const makeInvoice=()=>createInvoice({id:'LAYOUT-TEST',customer:'Test customer',phone:'+918439364075',customerGstin:'09ABCDE1234F1Z5',customerAddress:'Test address',amount:3100,paid:1000,due:'2026-12-01',tracking:'TEST',outfitItems:[{description:'Kurta',quantity:1,rate:1100,amount:1100},{description:'Jacket',quantity:1,rate:2000,amount:2000}]},{name:'Test store',address:'Test store address',gstTreatment:'regular',gstin:'09ABCDE1234F1Z5',state:'Uttar Pradesh',stateCode:'09',sac:'998822',gstRate:5},'Owner',{});
test('Invoice line GST adds to the existing invoice tax without changing prices',()=>{
 const invoice=makeInvoice(),rows=invoiceDisplayRows(invoice);
 assert.equal(Math.round(rows.reduce((n,r)=>n+r.taxAmount,0)*100),Math.round(invoice.tax.totalTax*100));
 assert.equal(rows.reduce((n,r)=>n+r.amount,0),invoice.total);
 const html=invoiceMarkup(invoice);
 for(const label of ['Bill To','Invoice Details','GSTIN: 09ABCDE1234F1Z5','Invoice Amount In Words','Authorized Signatory','Terms and Conditions','CGST','SGST'])assert.ok(html.includes(label),label);
 assert.ok(html.includes('src="/brand/anands-atelier-logo.svg"'));assert.ok(html.includes('alt="Anand’s Atelier logo"'));
 assert.ok(html.includes('Incl. GST'));assert.ok(!html.includes('Round off'));assert.ok(!html.includes('Earned Points'));
});
test('Invoice rendering escapes customer content and rejects unsafe QR addresses',()=>{
 const invoice=makeInvoice();invoice.customer.name='<img src=x onerror=alert(1)>';invoice.items[0].description='<script>alert(1)</script>';
 const html=invoiceMarkup({...invoice,payment:{upiId:'test@upi'}},{qrUrl:'javascript:alert(1)'});
 assert.ok(!invoiceMarkup(invoice,{logoUrl:'javascript:alert(1)'}).includes('javascript:'));
 assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('javascript:'));
 const unregistered=invoiceMarkup({...invoice,treatment:'unregistered',taxBreakdown:[],tax:{totalTax:0,rate:0}});
 assert.ok(!unregistered.includes('aria-label="GST summary"'));assert.ok(unregistered.includes('No GST has been charged'));
});
