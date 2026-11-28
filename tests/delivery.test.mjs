import test from 'node:test';
import assert from 'node:assert/strict';
import { deliveryUrgency } from '../src/lib/delivery.js';
test('Delivery markers cover overdue, three-day and six-day boundaries in India time',()=>{
 const now=new Date('2026-11-15T20:00:00Z'); // 16 November in India
 assert.equal(deliveryUrgency('2026-11-15',false,now).label,'Overdue by 1 day');
 assert.equal(deliveryUrgency('2026-11-16',false,now).label,'Due today');
 assert.equal(deliveryUrgency('2026-11-19',false,now).tone,'urgent');
 assert.equal(deliveryUrgency('2026-11-20',false,now).tone,'soon');
 assert.equal(deliveryUrgency('2026-11-22',false,now).tone,'soon');
 assert.equal(deliveryUrgency('2026-11-23',false,now),null);
 assert.equal(deliveryUrgency('2026-11-15',true,now),null);
 assert.equal(deliveryUrgency('invalid',false,now),null);
});
