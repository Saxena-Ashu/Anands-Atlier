import test from 'node:test';
import assert from 'node:assert/strict';
import {invoiceNotification} from '../server/invoice-notification.mjs';
test('Generated bills, receipts and final settlements attach PDFs; reminders stay text only',async()=>{
 const order={customer:'Customer',tracking:'TESTTRACK',invoice:{number:'AA/123',total:1000,paid:200,balance:800}};let renders=0;
 const render=async invoice=>{renders++;assert.equal(invoice,order.invoice);return Buffer.from('%PDF-1.7\nTest fixture')};
 for(const event of ['Bill finalised','Invoice updated']){const result=await invoiceNotification(order,event,'https://example.test',render);assert.equal(result.document.mimetype,'application/pdf');assert.ok(result.document.filename.endsWith('.pdf'));assert.match(result.caption,/TESTTRACK/);assert.equal(Buffer.from(result.document.base64,'base64').subarray(0,5).toString(),'%PDF-')}
 order.invoice.paid=1000;order.invoice.balance=0;assert.ok((await invoiceNotification(order,'Invoice updated','',render)).document);
 const reminder=await invoiceNotification(order,'Payment reminder','',render);assert.equal(reminder.document,undefined);assert.equal(renders,3);assert.ok(!reminder.caption.includes('TESTTRACK'));
 await assert.rejects(invoiceNotification(order,'Bill finalised','',async()=>Buffer.from('invalid')),/valid PDF/);
});
