export async function api(path, body) {
  const r = await fetch('/api/' + path, body ? {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  } : {});
  if (r.status === 401 && path !== 'login') window.dispatchEvent(new Event('atelier-session-expired'));
  const d = await r.json().catch(()=>null);
  if (!r.ok) {
    if(path==='whatsapp/send'&&body?.audience==='all'&&d?.error==='Select a customer from this store')throw Error('The Render backend is running an older version that requires individual customers. Deploy the latest main branch on Render, then refresh this page.');
    if([502,503,504].includes(r.status)&&!d?.error)throw Error('The backend is temporarily unavailable. Wait a moment and try again. If this continues, check the Render service logs.');
    if(path==='order'&&body?.action&&d?.error==='Invalid order action')throw Error('The backend is running an older version. In its terminal, press Ctrl+C and run npm start, then try again.');
    throw Error(d?.error || `Request failed (${r.status})`);
  }
  if(!d)throw Error('The backend returned an invalid response. Refresh the page and try again.');
  return d;
}

