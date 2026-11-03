import test from 'node:test';
import assert from 'node:assert/strict';
import { inrWords } from '../server/invoices.mjs';
test('Invoice amount in words handles rupees, paise and Indian numbering',()=>{
  assert.equal(inrWords(5500),'Rupees Five Thousand Five Hundred Only');
  assert.equal(inrWords(123456.78),'Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six and Seventy Eight Paise Only');
  assert.equal(inrWords(0),'Rupees Zero Only');
  assert.equal(inrWords(12.995),'Rupees Thirteen Only');
});
