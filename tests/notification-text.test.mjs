import test from 'node:test';
import assert from 'node:assert/strict';
import {invoiceMessage,statusMessage} from '../server/notification-text.mjs';
const order={customer:'Customer',tracking:'A1B2C3D4E5F60708',garment:'Kurta and coat',status:'Cutting',invoice:{number:'INV-1',total:2000,paid:500,balance:1500}};
test('Invoice PDF captions include the tracking ID, public tracking link and payment figures',()=>{
 for(const event of ['Bill finalised','Invoice updated']){const caption=invoiceMessage(order,event,'https://atelier.example');assert.ok(caption.includes(order.tracking));assert.ok(caption.includes('https://atelier.example/?track=1&code='+order.tracking));assert.ok(caption.includes('INV-1'));assert.ok(caption.includes('1,500'));assert.ok(caption.length<1024)}
 const local=invoiceMessage(order,'Bill finalised');assert.ok(local.includes(order.tracking));assert.ok(!local.includes('localhost'));
});
test('Per-outfit status messages describe the changed garment even if the overall order stage is unchanged',()=>{
 const text=statusMessage(order,[{id:'coat',description:'Coat',status:'Ready for trial'}]);assert.ok(text.includes('Coat: Ready for trial'));assert.ok(!text.includes('Kurta and coat: Cutting'));assert.ok(text.includes(order.tracking));assert.ok(!statusMessage(order,[{description:'Coat',status:'Awaiting assignment'}]).includes('assignment'));
});

test('Payment reminders include only payment amounts and a courteous note, without bill or tracking details',()=>{
 const text=invoiceMessage(order,'Payment reminder','https://atelier.example');
 assert.ok(text.includes('Total amount: ₹2,000.00'));
 assert.ok(text.includes('Paid amount: ₹500.00'));
 assert.ok(text.includes('Balance amount: ₹1,500.00'));
 assert.ok(text.includes('Thank you for your trust'));
 for(const excluded of [order.tracking,order.invoice.number,'https://','attached','Kurta'])assert.ok(!text.includes(excluded));
});
