import { create, ev } from '@open-wa/wa-automate';
import QRCode from 'qrcode';
import path from 'node:path';
const [sessionId, directory] = process.argv.slice(2);
let client, stopping = false;
const send = payload => process.connected && process.send(payload);
const listen = (event, callback) => ev.on(event, (data, id) => { if (id === sessionId) callback(data); });
listen('qr.**', async value => {
  if (typeof value !== 'string' || !value) return;
  try { send({ type: 'qr', image: value.startsWith('data:image/png;base64,') ? value : await QRCode.toDataURL(value, { width: 300, margin: 3, errorCorrectionLevel: 'M' }) }); }
  catch { send({ type: 'state', state: 'error', message: 'The QR code could not be rendered. Restart the connection.' }); }
});
listen('launch.auth.qr.scanned', () => send({type:'state',state:'linking'}));
listen('session.connection.disconnected', () => send({ type:'state',state:'reconnecting' }));
async function stop(){if(stopping)return;stopping=true;try{await client?.stop('Atelier session stopped')}finally{send({type:'stopped'});process.exit(0)}}
process.on('message',async request=>{
  if(request.type==='stop')return stop();
  if(request.type!=='send')return;
  if(!client||client.getState()!=='READY')return send({type:'send-result',id:request.id,error:'WhatsApp is not ready',notSent:true});
  try{const messageId=await client.sendText(request.to+'@c.us',request.text);send({type:'send-result',id:request.id,messageId})}
  catch(error){send({type:'send-result',id:request.id,error:error?.code==='LICENSE_REQUIRED'?'OpenWA requires a license to start a chat with this number. Ask the customer to message the store first or configure a license.':String(error?.message||'OpenWA could not send the message').slice(0,350),notSent:error?.outcome==='not_sent'||error?.code==='LICENSE_REQUIRED'})}
});
process.on('disconnect',stop);
process.on('SIGINT',stop);
process.on('SIGTERM',stop);
try{
  client=await create({sessionId,sessionDataPath:directory,userDataDir:path.join(directory,'profile'),headless:true,qrLogSkip:true,qrTimeout:180,eventMode:false,browser:{cacheDirectory:path.join(directory,'..','browser-cache')},...(process.env.OPENWA_CHROME_PATH?{executablePath:process.env.OPENWA_CHROME_PATH}:{}),...(process.env.OPENWA_LICENSE_KEY?{licenseKey:process.env.OPENWA_LICENSE_KEY}:{})});
  if(stopping)await stop();
  const number=await client.getHostNumber();
  send({type:'ready',number:String(number||'').replace(/\D/g,'')});
  client.onStateChanged(state=>{if(state==='CONNECTED')send({type:'state',state:'connected'});else if(['UNPAIRED','UNPAIRED_IDLE'].includes(state))send({type:'state',state:'unpaired'});else if(['TIMEOUT','CONFLICT','UNLAUNCHED'].includes(state))send({type:'state',state:'reconnecting'})});
}catch(error){send({type:'state',state:'error',message:String(error?.message||'OpenWA could not start').slice(0,350)});process.exitCode=1;process.disconnect()}
