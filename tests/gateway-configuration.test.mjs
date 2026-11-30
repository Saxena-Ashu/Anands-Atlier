import test from 'node:test';
import assert from 'node:assert/strict';
import {configuredGateway} from '../server/whatsapp/provision.mjs';
test('Hosted deployments require an external gateway and never attempt Windows provisioning',()=>{
 assert.throws(()=>configuredGateway({NODE_ENV:'production'}),/not configured/);
 assert.throws(()=>configuredGateway({NODE_ENV:'production',OPENWA_RUNTIME_DIR:'D:\\Billing'}),/not configured/);
 assert.throws(()=>configuredGateway({NODE_ENV:'production',OPENWA_GATEWAY_URL:'https://gateway.example'}),/OPENWA_GATEWAY_KEY/);
 assert.throws(()=>configuredGateway({NODE_ENV:'production',OPENWA_GATEWAY_KEY:'test'}),/OPENWA_GATEWAY_URL/);
 assert.throws(()=>configuredGateway({NODE_ENV:'production',OPENWA_GATEWAY_URL:'http://localhost:2785',OPENWA_GATEWAY_KEY:'test'}),/not localhost/);
});
test('Hosted gateway URLs are validated and normalized without leaking or inventing credentials',()=>{
 for(const address of ['https://gateway.example','https://gateway.example/api/'])assert.deepEqual(configuredGateway({NODE_ENV:'production',OPENWA_GATEWAY_URL:address,OPENWA_GATEWAY_KEY:'test'}),{url:'https://gateway.example/api',key:'test'});
 for(const address of ['not a url','file:///test','https://user:password@gateway.example','https://gateway.example?key=secret'])assert.throws(()=>configuredGateway({OPENWA_GATEWAY_URL:address,OPENWA_GATEWAY_KEY:'test'}));
 assert.equal(configuredGateway({NODE_ENV:'development'}),null);
});

test('Bundled production gateway boots with automatic credentials',()=>{assert.equal(configuredGateway({NODE_ENV:'production',OPENWA_EMBEDDED:'true'}),null)});
