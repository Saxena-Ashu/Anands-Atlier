import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const data = path.resolve(process.env.OPENWA_DATA_DIR || process.env.DATA_DIR || (process.env.OPENWA_EMBEDDED==='true'?'/tmp/atelier':'data'), 'openwa-gateway');
const localUrl = 'http://127.0.0.1:2785/api';
let provisioning;

async function healthy() {
  try {
    return (await fetch(localUrl + '/health', { signal: AbortSignal.timeout(1500) })).ok;
  } catch {
    return false;
  }
}

async function provision() {
  const runtime = process.env.OPENWA_RUNTIME_DIR || (process.platform==='win32'?'D:/Work/Products/Billing/billing/tools/openwa/runtime':'/opt/openwa');
  const keyFile = path.join(data, '.api-key');
  if (!(await healthy())) {
    const executable = process.platform==='win32'?path.join(runtime,'node.exe'):process.execPath;
    const entry = path.join(runtime, 'server', 'dist', 'main.js');
    try { await Promise.all([fs.access(executable), fs.access(entry)]); }
    catch { throw new Error('Bundled OpenWA runtime is missing. Deploy the latest Docker image or configure an external gateway.'); }

    await fs.mkdir(data, { recursive: true });
    const pepperFile = path.join(data, '.api-pepper');
    try { await fs.writeFile(pepperFile, randomBytes(48).toString('base64url'), { flag: 'wx', mode: 0o600 }); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }

    const child = spawn(executable, [entry], {
      cwd: data, detached: true, windowsHide: true, stdio: 'ignore',
      env: {
        ...process.env,
        NODE_ENV: 'production', PORT: '2785', BIND_HOST: '127.0.0.1',
        API_KEY_PEPPER: (await fs.readFile(pepperFile, 'utf8')).trim(),
        OPENWA_DATA_DIR: data, PLUGIN_STATE_DIR: data, PLUGINS_DIR: path.join(data, 'plugins'),
        BAILEYS_AUTH_DIR: path.join(data, 'baileys'), BOOTSTRAP_KEY_FILE: keyFile,
        DATABASE_TYPE: 'sqlite', DATABASE_NAME: path.join(data, 'openwa.sqlite'),
        MAIN_DATABASE_NAME: path.join(data, 'main.sqlite'), DATABASE_SYNCHRONIZE: 'true',
        DATABASE_LOGGING: 'false', ENGINE_TYPE: 'baileys', SESSION_DATA_PATH: path.join(data, 'sessions'),
        AUTO_START_SESSIONS: 'true', REDIS_ENABLED: 'false', QUEUE_ENABLED: 'false',
        CACHE_ENABLED: 'false', STORAGE_TYPE: 'local', STORAGE_LOCAL_PATH: path.join(data, 'media')
      }
    });
    let failed = false;
    child.on('error', () => { failed = true; });
    child.on('exit', () => { failed = true; });
    child.unref();
    for (let attempt = 0; attempt < 60; attempt++) {
      if (await healthy()) break;
      if (failed) throw new Error('The local OpenWA runtime exited during startup.');
      if (attempt === 59) throw new Error('The local OpenWA runtime did not become ready.');
      await sleep(1000);
    }
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    const key = (await fs.readFile(keyFile, 'utf8').catch(() => '')).trim();
    if (key) return { url: localUrl, key };
    await sleep(500);
  }
  throw new Error('The gateway did not generate an Atelier key. Check whether another OpenWA instance is using port 2785.');
}

export function configuredGateway(env=process.env){
  const key=env.OPENWA_GATEWAY_KEY?.trim(),address=env.OPENWA_GATEWAY_URL?.trim();
  if(!key&&!address){
    if(env.NODE_ENV==='production'&&env.OPENWA_EMBEDDED!=='true')throw Error('WhatsApp gateway is not configured. Set OPENWA_GATEWAY_URL and OPENWA_GATEWAY_KEY on Render to a running OpenWA gateway. A Windows OPENWA_RUNTIME_DIR cannot be used on Render.');
    return null;
  }
  if(!key)throw Error('Set OPENWA_GATEWAY_KEY to the API key of your OpenWA gateway.');
  if(!address&&env.NODE_ENV==='production')throw Error('Set OPENWA_GATEWAY_URL to the public URL of your OpenWA gateway.');
  let url;
  try{url=new URL(address||localUrl)}catch{throw Error('OPENWA_GATEWAY_URL must be a valid HTTP or HTTPS gateway address.')}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw Error('OPENWA_GATEWAY_URL must be an HTTP or HTTPS address without credentials, query parameters or fragments.');
  if(env.NODE_ENV==='production'&&['localhost','127.0.0.1','0.0.0.0','[::1]'].includes(url.hostname))throw Error('OPENWA_GATEWAY_URL must point to your hosted gateway, not localhost.');
  return {url:url.href.replace(/\/+$/,'').replace(/\/api$/,'')+'/api',key};
}

export async function gatewayCredentials() {
  const configured=configuredGateway();
  if(configured)return configured;
  if (!provisioning) provisioning = provision().catch(error => { provisioning = undefined; throw error; });
  return provisioning;
}
