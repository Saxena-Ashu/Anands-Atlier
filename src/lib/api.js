export async function api(path, body) {
  const r = await fetch('/api/' + path, body ? {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  } : {});
  if (r.status === 401 && path !== 'login') window.dispatchEvent(new Event('atelier-session-expired'));
  const d = await r.json();
  if (!r.ok) throw Error(d.error || 'Request failed');
  return d;
}

