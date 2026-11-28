import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesOrderSearch} from '../src/lib/search.js';
test('Customer search matches phone formatting, multi-field terms and invoice history',()=>{
 const order={id:'AT-1051',customer:'Sneh Kumar',phone:'+91 98765-43210',customerAddress:'Haldwani',garment:'Linen suit',invoice:{number:'AA/26-27/00003',customer:{name:'Sneh Kumar',phone:'919876543210',address:'Old address'}}};
 for(const query of ['9876543210','+91 98765 43210','sneh suit','26-27/00003','haldwani','old address','Main store'])assert.equal(matchesOrderSearch(order,query,'Main store'),true,query);
 assert.equal(matchesOrderSearch(order,'wrong name','Main store'),false);
 assert.equal(matchesOrderSearch(order,'    '),true);
});
