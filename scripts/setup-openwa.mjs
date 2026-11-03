import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
if(process.platform!=='win32')throw Error('Install the zstd command with your system package manager.');
if(process.arch!=='x64')throw Error('The portable setup is for Windows x64. Install zstd for your architecture and put it on PATH.');
const root=path.resolve('data/openwa-runtime'),destination=path.join(root,'zstd'),binary=path.join(destination,'zstd-v1.5.7-win64','zstd.exe');
if(fs.existsSync(binary)){console.log('OpenWA runtime is already ready.');process.exit(0)}
fs.mkdirSync(destination,{recursive:true});
const url='https://github.com/meta/zstd/releases/download/v1.5.7/zstd-v1.5.7-win64.zip';
const response=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error(`Zstandard download failed: HTTP ${response.status}`);
const archive=Buffer.from(await response.arrayBuffer());
const hash=crypto.createHash('sha256').update(archive).digest('hex');
if(hash!=='acb4e8111511749dc7a3ebedca9b04190e37a17afeb73f55d4425dbf0b90fad9')throw Error('The Zstandard archive did not match the pinned checksum.');
const zip=path.join(root,'zstd-v1.5.7-win64.zip');fs.writeFileSync(zip,archive);
execFileSync('tar.exe',['-xf',zip,'-C',destination],{stdio:'inherit',windowsHide:true});
if(!fs.existsSync(binary))throw Error('Zstandard executable not found after extraction.');
console.log('OpenWA runtime is ready. Restart the app and open Stores → WhatsApp.');
