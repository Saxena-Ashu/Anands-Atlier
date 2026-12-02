import { gatewayCredentials } from './provision.mjs';


export function createGatewayWhatsApp({ getStores, persist, onChange, onReady, getCredentials = gatewayCredentials, requestSpacing = 1200 }) {
  const states = new Map();
  const pending = new Map();
  let timer, nextRequestAt = 0, requestQueue = Promise.resolve();
  const qrFetched = new Map(),nextMessageAt=new Map();
  const cooldowns = new Map();
  const limitKey = (path, method='GET') => method + ' ' + path.replace(/\/sessions\/[^/?]+/, '/sessions/:id').split('?')[0];
  const store = id => getStores().find(item => item.id === id);
  const session = id => store(id)?.whatsapp?.gatewaySessionId;
  function snapshot(id, includeQr = false) {
    const { qr, ...state } = states.get(id) || { state: 'disconnected' };
    return { store: id, enabled: Boolean(session(id)), ...state, ...(includeQr && qr ? { qr } : {}) };
  }
  function update(id, state) {
    const previous = states.get(id);
    if (JSON.stringify(previous) === JSON.stringify(state)) return;
    states.set(id, state);
    onChange();
    if (state.state === 'connected' && previous?.state !== 'connected') onReady(id);
  }
  async function rawRequest(path, { method = 'GET', body, key } = {}) {
    const credentials = await getCredentials();
    const response = await fetch(credentials.url + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(key ? 45000 : 12000),
      headers: { 'X-API-Key': credentials.key, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(key ? { 'Idempotency-Key': key } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const result = await response.json().catch(() => null);
    if (response.status === 429) {
      const seconds = Math.max(1, Number(response.headers.get('retry-after')) || 30);
      cooldowns.set(limitKey(path,method),Date.now()+seconds*1000);
      throw Object.assign(new Error(`OpenWA request limit reached. Try again in ${Math.ceil(seconds/60)} minute(s).`), {status:429, uncertain:false});
    }
    if (!response.ok) throw Object.assign(new Error(result?.message || 'OpenWA gateway returned HTTP ' + response.status), {
      status: response.status,
      uncertain: response.status >= 500 || ['IDEMPOTENCY_KEY_IN_PROGRESS','IDEMPOTENCY_OUTCOME_UNKNOWN'].includes(result?.code)
    });
    return result;
  }
  function request(path, options) {
    const operation = requestQueue.catch(() => {}).then(async () => {
      const remaining = (cooldowns.get(limitKey(path,options?.method)) || 0) - Date.now();
      if(remaining>0)throw Object.assign(new Error(`OpenWA request limit reached. Try again in ${Math.ceil(remaining/60000)} minute(s).`),{status:429,uncertain:false});
      const delay = nextRequestAt - Date.now();
      if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
      nextRequestAt = Date.now() + requestSpacing;
      return rawRequest(path, options);
    });
    requestQueue = operation;
    return operation;
  }
  const route = id => '/sessions/' + encodeURIComponent(session(id));
  async function remoteSession(id) {
    const sessions = await request('/sessions');
    if(!Array.isArray(sessions))throw new Error('Invalid OpenWA session list');
    const remote = sessions.find(item=>item.id===session(id));
    if(!remote)throw Object.assign(new Error('Saved OpenWA session was not found. Disconnect and connect again.'),{status:404});
    return remote;
  }
  async function refresh(id, remote = null) {
    remote ||= await remoteSession(id);
    if (remote.engineLoaded === false) {
      update(id, {state:'disconnected', message:'The saved session is stopped. Select Connect WhatsApp to resume it.'});
      return;
    }
    if (remote.status === 'ready') {
      update(id, { state: 'connected', number: remote.phone, connectedAt: remote.connectedAt });
    } else if (remote.status === 'qr_ready') {
      if (states.get(id)?.qr && Date.now() - (qrFetched.get(id) || 0) < 30000) return;
      const qr = await request(route(id) + '/qr');
      qrFetched.set(id, Date.now());
      update(id, { state: 'qr', qr: qr.qrCode });
    } else {
      const state = { initializing: 'starting', authenticating: 'linking', created: 'disconnected', disconnected: 'disconnected' }[remote.status] || 'error';
      update(id, { state, message: remote.lastError });
    }
  }
  async function run(id, action) {
    const previous = pending.get(id) || Promise.resolve();
    const operation = previous.catch(() => {}).then(async () => {
      try { await action(); }
      catch (error) {
        update(id, { state: 'error', message: error.message === 'fetch failed' ? 'Cannot reach the OpenWA gateway. Check the backend connection.' : error.message });
        throw error;
      }
      return snapshot(id, true);
    });
    pending.set(id, operation);
    try { return await operation; }
    finally { if (pending.get(id) === operation) pending.delete(id); }
  }
  return {
    snapshot, state: id => snapshot(id).state,
    start: id => run(id, async () => {
      update(id,{state:'starting',message:'Starting the saved WhatsApp session. The QR code will appear automatically.'});
      if (!session(id)) {
        const name = 'atelier-' + id;
        const existing = await request('/sessions?name=' + encodeURIComponent(name));
        const result = existing.find(item => item.name === name) || await request('/sessions', { method: 'POST', body: { name } });
        if (!result?.id) throw new Error('Gateway returned no session ID.');
        store(id).whatsapp = { gatewaySessionId: result.id };
        persist();
      }
      const current = await remoteSession(id);
      if (current.engineLoaded === false || ['created','disconnected','failed'].includes(current.status)) await request(route(id) + '/start', { method: 'POST' });
      await refresh(id);
    }),
    link: (id,sourceId) => run(id,async()=>{
      if(!store(id)||!store(sourceId)||id===sourceId)throw Error('Select another store connection.');
      if(session(id))throw Error('Disconnect this store before choosing another connection.');
      if(!session(sourceId)||snapshot(sourceId).state!=='connected')throw Error('Connect the source store WhatsApp first.');
      store(id).whatsapp={gatewaySessionId:session(sourceId)};persist();
      update(id,{...snapshot(sourceId),store:id});
    }),
    stop: id => run(id, async () => {
      if(session(id)&&getStores().some(other=>other.id!==id&&session(other.id)===session(id))){
        delete store(id).whatsapp;persist();update(id,{state:'disconnected'});return;
      }
      if (session(id)) {
        const remoteRoute = route(id);
        const remote = await remoteSession(id).catch(error => { if(error.status!==404)throw error; return null; });
        if(remote?.engineLoaded === false) await request(remoteRoute + '/start', {method:'POST'});
        try { if(remote) await request(remoteRoute + '/logout', { method: 'POST' }); }
        catch (error) { if (error.status !== 404) throw error; }
        try { await request(remoteRoute, { method: 'DELETE' }); }
        catch (error) { if (error.status !== 404) throw error; }
        delete store(id).whatsapp;
        persist();
      }
      update(id, { state: 'disconnected' });
    }),
    async send(id, key, to, text, document, options={}) {
      if (!session(id) || snapshot(id).state !== 'connected') throw Object.assign(new Error('Store session is not ready'), { uncertain: false });
      try {
        const account=session(id),at=Math.max(Date.now(),nextMessageAt.get(account)||0);nextMessageAt.set(account,at+(options.bulk?15000:3000));
        if(at>Date.now())await new Promise(resolve=>setTimeout(resolve,at-Date.now()));
        const chatId = to + '@c.us';
        const body = document ? { chatId, ...document, caption: text } : { chatId, text };
        const result = await request(route(id) + (document ? '/messages/send-document' : '/messages/send-text'), { method: 'POST', key, body });
        if (!result?.messageId) throw new Error('Gateway returned no message ID.');
        return result.messageId;
      } catch (error) {
        error.uncertain ??= true;
        throw error;
      }
    },
    restore() {
      let polling=false;
      const poll = async () => {
        if(polling||!getStores().some(item=>session(item.id)))return;
        polling=true;
        try {
          const remotes=await request('/sessions');
          if(!Array.isArray(remotes))throw new Error('Invalid OpenWA session list');
          for(const item of getStores()) {
            if(!session(item.id)||pending.has(item.id))continue;
            const remote=remotes.find(r=>r.id===session(item.id));
            if(remote) await run(item.id,()=>refresh(item.id,remote)).catch(()=>{});
            else update(item.id,{state:'error',message:'Saved gateway session is missing. Disconnect and connect again.'});
          }
        } catch(error) {
          for(const item of getStores())if(session(item.id)&&!pending.has(item.id))update(item.id,{state:'error',message:error.message});
        } finally {polling=false;}
      };
      void poll();
      timer=setInterval(poll,15000);
      timer.unref();
    },
    stopAll() { clearInterval(timer); }
  };
}
