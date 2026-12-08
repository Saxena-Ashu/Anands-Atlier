import {invoiceMessage,statusMessage} from './notification-text.mjs';
import { invoicePdf } from './invoice-pdf.mjs';
import { whatsappNumber } from './whatsapp/number.mjs';
import crypto from 'node:crypto';
import { db, save, flushStorage, storageError } from './database.mjs';
import { createGatewayWhatsApp } from './whatsapp/gateway.mjs';
let publish=()=>{};
export const onWhatsAppChange=callback=>{publish=callback};
export const whatsapp=createGatewayWhatsApp({getStores:()=>db.stores,persist:save,onChange:()=>publish(),onReady:()=>void flushNotifications()});
export function publicAppUrl() {
  try {
    const url = new URL(process.env.PUBLIC_APP_URL?.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) return '';
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (host === 'localhost' || host.endsWith('.localhost') || host.startsWith('127.') || host === '0.0.0.0' || host === '[::1]') return '';
    return url.href.replace(/\/+$/, '');
  } catch {
    return '';
  }
}
const invoiceEvents = ['Bill finalised', 'Invoice updated', 'Payment reminder'];
const pending=['waiting_connection','waiting_public_url','queued','sending'];
function enqueue({store,to,event,orderId,offerId,text,expiresAt,route},persist=true){
  db.messages??=[];
  const existing=db.messages.find(m=>m.store===store&&m.to===to&&m.event===event&&m.orderId===orderId&&m.offerId===offerId&&m.text===text&&pending.includes(m.state));
  if(existing)return existing;
  const message={id:crypto.randomUUID(),store,to,event,orderId,offerId,text,expiresAt,route,state:event==='Design references requested'&&!publicAppUrl()?'waiting_public_url':whatsapp.state(store)==='connected'?'queued':'waiting_connection',created:new Date().toISOString()};
  db.messages.unshift(message);if(persist)save();return message;
}
function link(route){const base=publicAppUrl();return base?`${base}/${route}`:''}
export function queueNotification(order,event,changedOutfits){
  if(!order.phone)return null;
  const to=whatsappNumber(order.phone);if(!to)return null;
  let detail,expiresAt,route;
  if(event==='Design references requested'){
    route='?reference='+order.uploadToken;expiresAt=new Date(new Date(order.created).getTime()+7*86400000).toISOString();
    detail=`Please share your reference designs and suggestions for ${order.garment}.`;
  }else if(invoiceEvents.includes(event)&&order.invoice){
    return enqueue({store:order.store,to,event,orderId:order.id,text:invoiceMessage(order,event,publicAppUrl())});
  }else{
    route='?track=1&code='+order.tracking;detail=statusMessage(order,changedOutfits);
  }
  return enqueue({store:order.store,to,event,orderId:order.id,text:`Hello ${order.customer},\n\n${detail}\n\nAnand’s Atelier`,expiresAt,route});
}
export function queueOffer({offer,store,to,customer,persist=true}){
  const previous=(db.messages||[]).find(m=>m.offerId===offer.id&&m.to===to&&!['failed','expired'].includes(m.state));if(previous)return previous;
  const route='?offer='+offer.id;
  return enqueue({store,to,event:'Offer shared',offerId:offer.id,route,expiresAt:offer.until?new Date(offer.until+'T23:59:59+05:30').toISOString():undefined,text:`Hello ${customer},\n\n${offer.title}\n${offer.description}${offer.until?'\nValid through '+offer.until:''}\n\nAnand’s Atelier`},persist);
}
export function recoverQueue(){for(const message of db.messages||[])if(message.state==='sending'){message.state='needs_review';message.error='The app restarted before the send was confirmed. Check the WhatsApp chat before retrying.'}save()}
const inFlight=new Map();
export function sendNotificationNow(message){
 if(inFlight.has(message.id))return inFlight.get(message.id);
 const operation=deliverNotification(message).finally(()=>inFlight.delete(message.id));inFlight.set(message.id,operation);return operation;
}
async function deliverNotification(message) {
  if (message.state === 'sending') return;
  const blocker = whatsapp.state(message.store) !== 'connected'
    ? 'Connect this store’s WhatsApp before sending.'
    : !publicAppUrl() && message.event === 'Design references requested'
      ? 'Configure the public customer URL before sending this upload link.'
      : message.expiresAt && new Date(message.expiresAt).getTime() < Date.now()
        ? 'This message link has expired.'
        : null;
  if (blocker) {
    message.state = 'failed';
    message.error = blocker;
    save();
    publish();
    return;
  }
    const order=db.orders.find(o=>o.id===message.orderId);
    if(order && whatsappNumber(order.phone)!==whatsappNumber(message.to)){
      message.state='failed';
      message.error='Customer number changed. Queue a fresh message from the order.';
      save();publish();return;
    }
    if(storageError())return;
    message.state='sending';save();publish();
    try {
      await flushStorage();
      let caption = message.text + (message.route && publicAppUrl() ? '\n\n' + link(message.route) : '');
      let document;
      if (invoiceEvents.includes(message.event)) {
        if (!order?.invoice) throw new Error('No issued invoice exists for this message.');
        if(message.event!=='Payment reminder'){
        const pdf = await invoicePdf(order.invoice);
        document = {
          base64: pdf.toString('base64'),
          mimetype: 'application/pdf',
          filename: 'Anands-Atelier-' + order.invoice.number.replace(/[^a-z0-9_-]/gi, '-') + '.pdf'
        };
        }
        caption = invoiceMessage(order,message.event,publicAppUrl());
      }
      message.providerId = await whatsapp.send(message.store, document ? message.id + '-pdf' : message.id, whatsappNumber(message.to), caption, document, {bulk:message.event==='Offer shared'});
      message.state = 'accepted';
      message.acceptedAt = new Date().toISOString();
      delete message.error;
    } catch (error) {
      message.state = error.uncertain ? 'needs_review' : 'failed';
      message.error = error.message;
    }
    save();publish();
}

let sending = false;
export async function flushNotifications() {
  if (sending) return;
  sending = true;
  try {
    for (const message of [...(db.messages || [])].reverse().sort((a,b)=>Number(a.event==='Offer shared')-Number(b.event==='Offer shared'))) {
      if (!pending.includes(message.state) || message.state === 'sending' || !message.text) continue;
      if (whatsapp.state(message.store) !== 'connected') continue;
      if (!publicAppUrl() && message.event === 'Design references requested') continue;
      await sendNotificationNow(message);
      if(message.event==='Offer shared')break;
    }
  } finally {
    sending = false;
  }
}
