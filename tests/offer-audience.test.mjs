import test from 'node:test';
import assert from 'node:assert/strict';
import {offerRecipients} from '../server/offer-audience.mjs';
test('Offer audience includes old delivered customers, deduplicates normalized phones and scopes by store',()=>{
 const orders=[{store:'s1',phone:'9999999999',status:'Delivered'},{store:'s2',phone:'+919999999999',status:'Cutting'},{store:'s2',phone:'+918888888888',status:'Delivered'},{store:'s1',phone:'invalid'}];
 assert.equal(offerRecipients(orders,{store:'all'},{role:'Owner'}).size,2);
 assert.equal(offerRecipients(orders,{store:'s1'},{role:'Owner'}).size,1);
 const cashier=offerRecipients(orders,{store:'all'},{role:'Cashier',store:'s2'});assert.equal(cashier.size,2);assert.ok([...cashier.values()].every(o=>o.store==='s2'));
});
