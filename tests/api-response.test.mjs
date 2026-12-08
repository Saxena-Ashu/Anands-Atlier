import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../src/lib/api.js';

test('API surfaces proxy failures and preserves WhatsApp validation errors',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response('<html>Bad Gateway</html>',{status:502}));
 await assert.rejects(api('whatsapp',{action:'disconnect'}),/backend is temporarily unavailable/);
 globalThis.fetch=async()=>Response.json({error:'Connect this store’s WhatsApp before sending.'},{status:400});
 await assert.rejects(api('whatsapp/send',{orderId:'test'}),/Connect this store/);
 globalThis.fetch=async()=>Response.json({error:'Select a customer from this store'},{status:400});
 await assert.rejects(api('whatsapp/send',{offerId:'test',audience:'all'}),/Render backend is running an older version/);
 await assert.rejects(api('whatsapp/send',{offerId:'test',phone:'123'}),/Select a customer from this store/);
 globalThis.fetch=async()=>Response.json({ok:true});assert.deepEqual(await api('health'),{ok:true});
});
