import { gatewayCredentials } from './provision.mjs';


export function createGatewayWhatsApp({ getStores, persist, onChange, onReady }) {
  const states = new Map();
  const pending = new Set();
  let timer;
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
  async function request(path, { method = 'GET', body, key } = {}) {
    const credentials = await gatewayCredentials();
    const response = await fetch(credentials.url + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(key ? 45000 : 12000),
      headers: { 'X-API-Key': credentials.key, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(key ? { 'Idempotency-Key': key } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw Object.assign(new Error(result?.message || 'OpenWA gateway returned HTTP ' + response.status), {
      status: response.status,
      uncertain: response.status >= 500 || ['IDEMPOTENCY_KEY_IN_PROGRESS','IDEMPOTENCY_OUTCOME_UNKNOWN'].includes(result?.code)
    });
    return result;
  }
  const route = id => '/sessions/' + encodeURIComponent(session(id));
  async function refresh(id) {
    const remote = await request(route(id));
    if (remote.status === 'ready') {
      if (remote.phone && getStores().some(other => other.id !== id && states.get(other.id)?.number === remote.phone)) {
        update(id, { state: 'error', message: 'This WhatsApp number is already connected to another store.' });
        return;
      }
      update(id, { state: 'connected', number: remote.phone, connectedAt: remote.connectedAt });
    } else if (remote.status === 'qr_ready') {
      const qr = await request(route(id) + '/qr');
      update(id, { state: 'qr', qr: qr.qrCode });
    } else {
      const state = { initializing: 'starting', authenticating: 'linking', created: 'disconnected', disconnected: 'disconnected' }[remote.status] || 'error';
      update(id, { state, message: remote.lastError });
    }
  }
  async function run(id, action) {
    if (pending.has(id)) return snapshot(id, true);
    pending.add(id);
    try { await action(); } catch (error) { update(id, { state: 'error', message: error.message === 'fetch failed' ? 'Start the OpenWA gateway and check OPENWA_GATEWAY_URL.' : error.message }); }
    finally { pending.delete(id); }
    return snapshot(id, true);
  }
  return {
    snapshot, state: id => snapshot(id).state,
    start: id => run(id, async () => {
      if (!session(id)) {
        const name = 'atelier-' + id;
        const existing = await request('/sessions?name=' + encodeURIComponent(name));
        const result = existing.find(item => item.name === name) || await request('/sessions', { method: 'POST', body: { name } });
        if (!result?.id) throw new Error('Gateway returned no session ID.');
        store(id).whatsapp = { gatewaySessionId: result.id };
        persist();
      }
      const current = await request(route(id));
      if (['created','disconnected','failed'].includes(current.status)) await request(route(id) + '/start', { method: 'POST' });
      await refresh(id);
    }),
    stop: id => run(id, async () => {
      if (session(id)) await request(route(id) + '/logout', { method: 'POST' });
      update(id, { state: 'disconnected' });
    }),
    async send(id, key, to, text, document) {
      if (!session(id) || snapshot(id).state !== 'connected') throw Object.assign(new Error('Store session is not ready'), { uncertain: false });
      try {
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
      const poll = () => { for (const item of getStores()) if (session(item.id)) void run(item.id, () => refresh(item.id)); };
      poll();
      timer = setInterval(poll, 2500);
      timer.unref();
    },
    stopAll() { clearInterval(timer); }
  };
}
