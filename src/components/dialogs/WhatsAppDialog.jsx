import {FeedbackMessage} from '../common/Feedback';
import { useEffect, useState } from 'react';

import { useWorkspace } from '../../context/WorkspaceContext';

import { Icon, Modal } from '../ui';

import { api } from '../../lib/api';

const styles=`

.whatsapp-session-intro{display:flex;gap:14px;align-items:center;margin-bottom:22px}.whatsapp-session-icon{display:grid;place-items:center;background:#eaf3e6;color:#7a996f;width:45px;height:45px;border-radius:12px}.whatsapp-session-intro h3{font:21px Georgia,serif;margin-bottom:6px}.whatsapp-session-intro p{font-size:14px}.whatsapp-session-state{margin-left:auto;white-space:nowrap}.whatsapp-qr-box{background:#f7f7ef;border:1px solid #e7e6d9;padding:25px;border-radius:8px;text-align:center;margin:18px 0}.whatsapp-qr-box img{width:235px;height:235px;max-width:100%;object-fit:contain;padding:8px;background:white;border-radius:6px}.whatsapp-qr-box h3{font:20px Georgia,serif;margin:10px 0}.whatsapp-qr-box p{font-size:14px}.whatsapp-steps{padding:0 0 0 20px;margin:17px 0;color:#777c6e;font-size:14px;line-height:1.9}.whatsapp-help{background:#f7f3e7;border:1px solid #e8e0c9;border-radius:5px;padding:12px;margin:18px 0;color:#97845b;font-size:12px}.whatsapp-outbox{border-top:1px solid #e9e6d9;padding-top:18px;margin-top:22px}.whatsapp-outbox h4{font-size:15px;margin-bottom:12px}.whatsapp-outbox-row{display:flex;gap:12px;justify-content:space-between;padding:10px 0;border-bottom:1px solid #eeebdf;font-size:12px}.whatsapp-outbox-row small{margin-top:5px;line-height:1.5}.whatsapp-disconnect{margin-top:14px;font-size:14px;color:#a17762}.whatsapp-disconnect-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.whatsapp-connected{background:#f2f6ef;border:1px solid #dfe9d9;padding:16px;border-radius:6px;color:#74896a;font-size:14px}.whatsapp-connected strong{display:block;font-size:16px;margin-bottom:6px}.whatsapp-session-intro .role-pill{font-size:11px}@media(max-width:700px){.whatsapp-session-intro{gap:9px}.whatsapp-session-intro h3{font-size:17px}.whatsapp-session-icon{width:36px;height:36px}.whatsapp-qr-box{padding:15px}.whatsapp-qr-box img{width:210px;height:210px}}

`;

const stateNames={disconnected:'Not linked',starting:'Starting OpenWA',qr:'Scan QR code',linking:'Linking device',connected:'Connected',reconnecting:'Reconnecting',unpaired:'Scan again',error:'Action needed'};

const messageNames={waiting_public_url:'Needs customer URL',waiting_connection:'Waiting for connection',queued:'Queued',sending:'Sending',accepted:'Submitted to WhatsApp',failed:'Failed',cancelled:'Cancelled',needs_review:'Check chat',expired:'Expired',awaiting_configuration:'Old unsent message'};

export default function WhatsAppDialog(){

  const {data,selected,setModal,notify,user}=useWorkspace();

  const store=data.stores.find(s=>s.id===selected);

  const [session,setSession]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[confirm,setConfirm]=useState(false),[workingAction,setWorkingAction]=useState(null);

  useEffect(()=>{if(busy)return;let active=true;const refresh=()=>api('whatsapp?store='+encodeURIComponent(selected)).then(r=>{if(active){setSession(r);setError('')}}).catch(e=>active&&setError(e.message));refresh();const timer=setInterval(refresh,4000);return()=>{active=false;clearInterval(timer)}},[selected,busy]);

  const status=session||data.integrations?.whatsapp?.find(s=>s.store===selected)||{state:'disconnected'};

  async function action(name,sourceStore){if(busy)return;setWorkingAction(name);setBusy(true);setError('');try{const result=await api('whatsapp',{store:selected,action:name,sourceStore});setSession(result);setConfirm(false);if(name==='disconnect')notify('Saved WhatsApp session removed for '+store.name)}catch(e){setError(e.message)}finally{setBusy(false);setWorkingAction(null)}}

  const connected=status.state==='connected';
  const reusable=user.role==='Owner'?data.stores.filter(s=>s.id!==selected&&data.integrations?.whatsapp?.some(w=>w.store===s.id&&w.state==='connected')):[];

  const linking=['starting','qr','linking','reconnecting'].includes(status.state);

  const outbox=(data.messages||[]).filter(m=>m.store===selected).slice(0,6);

  return <Modal title="Store WhatsApp" onClose={()=>setModal(null)}><style>{styles}</style><div className="whatsapp-session-intro"><span className="whatsapp-session-icon"><Icon name="whatsapp" size={25}/></span><div><h3>{store?.name}</h3><p>WhatsApp connection for this store</p></div><span className="role-pill whatsapp-session-state">{stateNames[status.state]||status.state}</span></div>

    {connected?<div className="whatsapp-connected"><strong>{status.number?'+'+status.number:'WhatsApp connected'}</strong>New quotations, invoices and order updates use this store’s number automatically. Your session will be restored when the app restarts.</div>:status.qr?<><div className="whatsapp-qr-box"><img src={status.qr} alt="WhatsApp device pairing QR code"/><h3>Scan to link this store</h3><p>The code refreshes automatically. Keep this window open while linking.</p></div><ol className="whatsapp-steps"><li>Open WhatsApp on the store’s phone.</li><li>Go to <strong>Linked devices → Link a device</strong>.</li><li>Scan this code. The connection will start automatically.</li></ol></>:linking?<div className="whatsapp-qr-box"><Icon name="clock" size={26}/><h3>{stateNames[status.state]}</h3><p>OpenWA is preparing the browser or restoring your saved sign-in.</p></div>:<><p className="modal-intro">Scan once with the store’s WhatsApp account. There is no Meta API key to enter.</p><button className="primary full" disabled={busy} onClick={()=>action('connect')}><Icon name="whatsapp" size={17}/>{workingAction==='connect'?'Starting…':'Connect WhatsApp'}</button></>}

    {!status.enabled&&!!reusable.length&&<section className="whatsapp-help"><strong>Use an existing store connection</strong><p>The same WhatsApp account can serve multiple stores.</p>{reusable.map(s=><button key={s.id} className="secondary" disabled={busy} onClick={()=>action('share',s.id)}>Use {s.name} WhatsApp</button>)}</section>}
    {status.message&&<FeedbackMessage>{status.message}</FeedbackMessage>}{error&&<FeedbackMessage>{error}</FeedbackMessage>}

    {!data.integrations?.publicAppUrl&&<p className="whatsapp-help">Customer upload links are held until <strong>PUBLIC_APP_URL</strong> points to an address customers can open.</p>}

    {(connected||linking||status.enabled)&&!confirm&&<button className="text-button whatsapp-disconnect" disabled={busy} onClick={()=>setConfirm(true)}>{connected?'Disconnect & forget saved session':'Cancel / forget saved session'}</button>}

    {confirm&&<div className="whatsapp-help"><strong>Forget this store’s connection?</strong><p>This removes the connection from this store. If other stores use the same account, their connection stays active. The last store disconnecting logs the account out.</p><div className="whatsapp-disconnect-actions"><button className="secondary" disabled={busy} onClick={()=>setConfirm(false)}>Keep connection</button><button className="primary" disabled={busy} onClick={()=>action('disconnect')}>{workingAction==='disconnect'?'Disconnecting…':'Disconnect & forget'}</button></div></div>}

    {!!outbox.length&&<section className="whatsapp-outbox"><h4>Recent store messages</h4>{outbox.map(m=><div className="whatsapp-outbox-row" key={m.id}><div>{m.event}<small>{m.orderId||'Offer'} · {new Date(m.created).toLocaleDateString('en-IN')}{m.error&&<><br/>{m.error}</>}</small></div><div><span>{messageNames[m.state]||m.state}</span>{m.state==='failed'&&<button className="text-button" onClick={async()=>{try{await api('whatsapp/retry',{id:m.id});notify('Submitted to WhatsApp')}catch(e){setError(e.message)}}}>Retry</button>}</div></div>)}</section>}

  </Modal>;

}
