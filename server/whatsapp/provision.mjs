import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const data = path.resolve(process.env.DATA_DIR || 'data', 'openwa-gateway');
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
  const runtime = process.env.OPENWA_RUNTIME_DIR || 'D:/Work/Products/Billing/billing/tools/openwa/runtime';
  const keyFile = path.join(data, '.api-key');
  if (!(await healthy())) {
    const executable = path.join(runtime, 'node.exe');
    const entry = path.join(runtime, 'server', 'dist', 'main.js');
    try { await Promise.all([fs.access(executable), fs.access(entry)]); }
    catch { throw new Error('OpenWA runtime is missing. Set OPENWA_RUNTIME_DIR to the Billing runtime folder.'); }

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

export async function gatewayCredentials() {
  const key = process.env.OPENWA_GATEWAY_KEY;
  if (key) {
    const url = (process.env.OPENWA_GATEWAY_URL || localUrl).replace(/\/+$/, '').replace(/\/api$/, '') + '/api';
    return { url, key };
  }
  if (!provisioning) provisioning = provision().catch(error => { provisioning = undefined; throw error; });
  return provisioning;
}


