import test from 'node:test';
import assert from 'node:assert/strict';
import {orderListRows} from '../src/lib/order-list.js';
test('Quotation register retains billed quotations and ignores production filters',()=>{
 const billed=Array.from({length:3},(_,i)=>({id:i,status:'Cutting',invoice:{number:'TEST'+i},quotationAmount:400}));
 assert.equal(orderListRows(billed,{page:'Quotations',filter:'In stitching'}).length,3);
 assert.equal(orderListRows(billed,{page:'Quotations',quotationFilter:'billed'}).length,3);
 assert.equal(orderListRows(billed,{page:'Quotations',quotationFilter:'pending'}).length,0);
 const pending={id:4,status:'Awaiting approval',invoice:null};
 assert.deepEqual(orderListRows([...billed,pending],{page:'Quotations',quotationFilter:'pending'}),[pending]);
 assert.equal(orderListRows(billed,{page:'Orders',filter:'In stitching'}).length,0);
});
