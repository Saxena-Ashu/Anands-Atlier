import test from 'node:test';
import assert from 'node:assert/strict';
import {convertMeasurements,validateMeasurements} from '../shared/measurements.mjs';
test('Measurements convert across four units and preserve custom fields',()=>{
 const cm=convertMeasurements({Chest:40,'Collar depth':2,Waist:''},'in','cm');
 assert.equal(cm.Chest,101.6);assert.equal(cm['Collar depth'],5.08);assert.equal(cm.Waist,'');
 assert.equal(convertMeasurements({Length:1},'ft','in').Length,12);
 assert.equal(convertMeasurements({Length:1000},'mm','cm').Length,100);
 assert.deepEqual(validateMeasurements({'Collar depth':'5.08',Chest:'101.6',Waist:''},'cm'),{measurements:{'Collar depth':5.08,Chest:101.6},measurementUnit:'cm'});
 assert.throws(()=>validateMeasurements({Chest:-1},'in'),/valid non-negative/);
 assert.throws(()=>validateMeasurements({Chest:Infinity},'mm'),/valid non-negative/);
 assert.throws(()=>validateMeasurements({Chest:10},'yards'),/Choose inches/);
 assert.throws(()=>validateMeasurements({Chest:40,chest:41},'in'),/unique/);
 assert.throws(()=>validateMeasurements(JSON.parse('{"__proto__":1}'),'in'),/unique/);
});
