import test from 'node:test';
import assert from 'node:assert/strict';
import {customerOutfits,customerHistory,customerStatus,isOrderClosed} from '../shared/outfit-progress.mjs';
test('Customer progress hides assignment stages and internal history fields',()=>{
 const order={status:'Awaiting assignment',garment:'Kurta',created:'2026-11-20T09:00:00Z',outfitItems:[{id:'kurta',description:'Kurta',quantity:2}],history:[{status:'Awaiting approval',at:'2026-11-20T09:00:00Z',by:'staff'},{status:'Awaiting assignment',at:'2026-11-21T09:00:00Z'},{status:'Kurta · Ready for trial',at:'2026-11-22T09:00:00Z'}]};
 assert.equal(customerStatus(order.status),'Order received');
 const outfits=customerOutfits(order);assert.equal(outfits.length,2);assert.ok(outfits.every(item=>item.status==='Order received'));
 const events=customerHistory(order.history);assert.deepEqual(events,[{status:'Order received',at:'2026-11-20T09:00:00Z'}]);assert.ok(!JSON.stringify(outfits).includes('assignment'));assert.equal(customerStatus('Ready for trial'),'Ready for trial');
});
test('Closed requires delivery and full settlement without changing the production stage',()=>{
 const order={invoice:{total:1000},amount:1000,paid:1000,status:'Ready for delivery'};
 assert.equal(isOrderClosed(order),false);order.status='Delivered';assert.equal(isOrderClosed(order),true);assert.equal(order.status,'Delivered');order.paid=999.99;assert.equal(isOrderClosed(order),false);
});
