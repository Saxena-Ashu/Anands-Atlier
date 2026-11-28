import test from 'node:test';
import assert from 'node:assert/strict';
import {allowedRequestOrigin} from '../server/request-origin.mjs';

test('Local Vite origins are accepted through the backend proxy without accepting external origins',()=>{
 const options={host:'127.0.0.1:3001',publicUrl:'https://workspace.anandsatelier.com'};
 for(const origin of ['http://localhost:5173','http://127.0.0.1:5173','http://127.0.0.1:3001',options.publicUrl])assert.equal(allowedRequestOrigin(origin,options),true);
 for(const origin of ['null','https://evil.example','http://localhost.evil.example:5173','http://localhost:9999'])assert.equal(allowedRequestOrigin(origin,options),false);
});
test('Production accepts only the configured frontend origin',()=>{
 const options={production:true,host:'localhost:5173',publicUrl:'https://workspace.anandsatelier.com'};
 assert.equal(allowedRequestOrigin(options.publicUrl,options),true);
 for(const origin of ['http://localhost:5173','http://127.0.0.1:5173','https://evil.example'])assert.equal(allowedRequestOrigin(origin,options),false);
});
