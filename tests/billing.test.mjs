import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateBill} from '../shared/billing.mjs';
import {createInvoice} from '../server/invoices.mjs';
import {invoiceDisplayRows,invoiceMarkup} from '../shared/invoice-display.mjs';
test('Bill discounts use paise and reject invalid amounts',()=>{
 assert.deepEqual(calculateBill(1000,'amount',125.5),{billingBaseAmount:1000,discount:{type:'amount',value:125.5,amount:125.5},amount:874.5});
 assert.equal(calculateBill(999.99,'percent',12.5).amount,874.99);
 assert.equal(calculateBill(1000).amount,1000);
 for(const args of [[0],[''],[Infinity],[1000,'amount',1000],[1000,'percent',101],[1000,'percent',-1],[1000,'amount',1.234],[1000,'none',10],[1000,'unknown',0]])assert.throws(()=>calculateBill(...args));
});
test('Discounts appear in invoices while net GST, payment balances and snapshots remain consistent',()=>{
 const store={name:'Test store',address:'Test address',gstTreatment:'regular',gstin:'09ABCDE1234F1Z5',state:'Uttar Pradesh',stateCode:'09',gstRate:18,sac:'998822',upiId:'test@upi'};
 const order={id:'DISCOUNT',customer:'Customer',garment:'Suit',amount:1000,quotationAmount:1000,paid:100,due:'2026-12-15',outfitItems:[{description:'Kurta',quantity:1,rate:400,amount:400},{description:'Jacket',quantity:1,rate:600,amount:600}],...calculateBill(1000,'percent',10)};
 const db={},invoice=createInvoice(order,store,'Owner',db);
 assert.equal(invoice.baseAmount,1000);assert.equal(invoice.total,900);assert.equal(invoice.discount.amount,100);assert.equal(invoice.balance,800);
 assert.equal(invoice.items.reduce((n,i)=>n+i.amount,0),1000);assert.equal(Math.round((invoice.subtotal+invoice.tax.totalTax)*100),90000);
 const rows=invoiceDisplayRows(invoice);assert.equal(Math.round(rows.reduce((n,r)=>n+r.taxAmount,0)*100),Math.round(invoice.tax.totalTax*100));assert.ok(rows.every(r=>r.taxAmount>=0));
 const html=invoiceMarkup(invoice);assert.ok(html.includes('Discount (10%)'));assert.ok(html.includes('Before discount'));assert.ok(html.includes('GST<small>After discount</small>'));assert.ok(html.includes('₹100.00'));assert.equal(invoice.items.some(i=>i.description==='Final price adjustment'),false);
 const number=invoice.number;order.paid=300;const updated=createInvoice(order,store,'Owner',db);assert.equal(updated.number,number);assert.equal(updated.discount.amount,100);assert.equal(updated.balance,600);assert.equal(updated.baseAmount,1000);
 Object.assign(order,calculateBill(2000,'percent',10),{customer:'Revised customer',customerAddress:'New address',outfitItems:[{description:'Revised suit',quantity:2,rate:1000,amount:2000}],trialDate:'2026-12-10',due:'2026-12-20'});
 const revised=createInvoice(order,{...store,gstRate:5,upiId:'other@bank'},'Owner',db,{revise:true});
 assert.equal(revised.number,number);assert.equal(revised.issuedAt,invoice.issuedAt);assert.equal(revised.tax.rate,18);assert.equal(revised.payment.upiId,'test@upi');assert.equal(revised.discount.amount,200);assert.equal(revised.total,1800);assert.equal(revised.balance,1500);assert.equal(revised.customer.name,'Revised customer');assert.equal(revised.items[0].quantity,2);assert.equal(revised.trialDate,'2026-12-10');assert.equal(revised.deliveryDate,'2026-12-20');assert.equal(Math.round((revised.subtotal+revised.tax.totalTax)*100),180000);
});
