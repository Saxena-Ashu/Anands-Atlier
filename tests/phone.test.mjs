import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRegisteredPhone,registeredPhoneNumber,splitRegisteredPhone,phoneCountries,countryCallingCode,phoneExample} from '../shared/phone.mjs';
test('Google numbering rules validate countries, prefixes and national lengths',()=>{
 for(const [country,number] of [['IN','8439364075'],['US','2025550123'],['GB','7400123456'],['AE','501234567'],['AU','412345678'],['IT','0212345678']])assert.ok(parseRegisteredPhone(number,country),country);
 assert.equal(registeredPhoneNumber('+91 84393 64075'),'918439364075');
 assert.equal(registeredPhoneNumber('918439364075'),'918439364075');
 assert.deepEqual(splitRegisteredPhone('+44 7400 123456'),{country:'GB',national:'7400123456'});
 assert.equal(parseRegisteredPhone('843936407','IN'),undefined);
 assert.equal(parseRegisteredPhone('84393640755','IN'),undefined);
 assert.equal(parseRegisteredPhone('0000000000','IN'),undefined);
 assert.equal(parseRegisteredPhone('50123456','AE'),undefined);
 assert.equal(parseRegisteredPhone('+447400123456','IN'),undefined);
 assert.equal(registeredPhoneNumber('+999123456789'), '');
 assert.equal(registeredPhoneNumber('+918439364075 ext 123'), '');
 assert.equal(registeredPhoneNumber(''), '');
 assert.ok(phoneCountries.length>200);assert.equal(countryCallingCode('IN'),'91');assert.ok(phoneExample('IN'));
});
