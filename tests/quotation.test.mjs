import test from 'node:test';
import assert from 'node:assert/strict';
import {indiaDate,validateOutfitItems,validateQuotationDetails,invoiceOutfitItems} from '../shared/quotation.mjs';
test('Outfit totals use item quantities and exact paise',()=>{
 const result=validateOutfitItems([{description:' Kurta ',quantity:2,rate:1200.25},{description:'Blouse',quantity:1,rate:799.5}]);
 assert.equal(result.amount,3200);assert.equal(result.outfitItems[0].amount,2400.5);assert.equal(result.outfitItems[0].description,'Kurta');assert.match(result.garment,/Kurta/);
 for(const items of [[],[{description:'',quantity:1,rate:20}],[{description:'Suit',quantity:0,rate:20}],[{description:'Suit',quantity:1.5,rate:20}],[{description:'Suit',quantity:1,rate:-1}],[{description:'Suit',quantity:1,rate:1.001}],[{description:'Suit',quantity:1,rate:0}]])assert.throws(()=>validateOutfitItems(items));
});
test('Important dates validate chronological order and real calendar dates',()=>{
 const body={orderDate:'2026-11-04',trialDate:'2026-11-20',due:'2026-11-25',outfitItems:[{description:'Suit',quantity:1,rate:500}]};
 const quote=validateQuotationDetails(body);assert.equal(quote.orderDate,'2026-11-04');assert.equal(quote.trialDate,'2026-11-20');
 assert.throws(()=>validateQuotationDetails({...body,due:'2026-11-03'}),/Delivery/);
 assert.throws(()=>validateQuotationDetails({...body,trialDate:'2026-11-26'}),/Trial/);
 assert.throws(()=>validateQuotationDetails({...body,trialDate:'2026-11-03'}),/Trial/);
 assert.throws(()=>validateQuotationDetails({...body,due:'2026-02-30'}),/valid/);
 assert.equal(validateQuotationDetails({...body,trialDate:''}).trialDate,'');
 assert.equal(indiaDate(new Date('2026-11-22T19:00:00Z')),'2026-11-23');
});
test('Legacy quotes remain editable and final invoice item amounts reconcile',()=>{
 const legacy=validateQuotationDetails({garment:'Suit',amount:500,due:'2026-11-12'},{created:'2026-11-01'});assert.equal(legacy.outfitItems.length,1);assert.equal(legacy.orderDate,'2026-11-01');
 const quote=validateOutfitItems([{description:'Kurta',quantity:2,rate:1000},{description:'Jacket',quantity:1,rate:1500}]);
 const lines=invoiceOutfitItems({...quote,fabric:'Linen',amount:3000},'9988');assert.equal(lines.length,3);assert.equal(lines[0].quantity,2);assert.equal(lines[2].amount,-500);assert.equal(lines.reduce((n,i)=>n+Math.round(i.amount*100),0),300000);
});

test('Each outfit retains its stable identity, measurements and unit',()=>{
 const result=validateOutfitItems([{id:'kurta',description:'Kurta',quantity:1,rate:1000,measurements:{Chest:40},measurementUnit:'in'},{id:'jacket',description:'Jacket',quantity:1,rate:1500,measurements:{Chest:105,'Collar depth':5},measurementUnit:'cm'}]);
 assert.equal(result.outfitItems[0].id,'kurta');assert.equal(result.outfitItems[0].measurements.Chest,40);assert.equal(result.outfitItems[1].measurementUnit,'cm');assert.equal(result.outfitItems[1].measurements.Chest,105);
 assert.throws(()=>validateOutfitItems([{id:'same',description:'A',quantity:1,rate:1},{id:'same',description:'B',quantity:1,rate:1}]),/unique/);
 assert.throws(()=>validateOutfitItems([{description:'A',quantity:1,rate:1,measurements:{Chest:-1}}]),/measurement/);
 assert.throws(()=>validateOutfitItems([{description:'A',quantity:1,rate:1,measurementUnit:'yards'}]),/unit|inches/);
});
test('Customer GSTIN is optional, normalized and retained for quotation edits',()=>{
 const body={garment:'Suit',amount:500,orderDate:'2026-11-04',due:'2026-11-30'};
 assert.equal(validateQuotationDetails(body).customerGstin,'');
 assert.equal(validateQuotationDetails({...body,customerGstin:'09abcde1234f1z5'}).customerGstin,'09ABCDE1234F1Z5');
 assert.equal(validateQuotationDetails(body,{customerGstin:'09ABCDE1234F1Z5'}).customerGstin,'09ABCDE1234F1Z5');
 assert.equal(validateQuotationDetails({...body,customerGstin:''},{customerGstin:'09ABCDE1234F1Z5'}).customerGstin,'');
 assert.throws(()=>validateQuotationDetails({...body,customerGstin:'invalid'}),/GSTIN/);
});
