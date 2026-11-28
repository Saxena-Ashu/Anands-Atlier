import {outfitProgress,customerStatus} from '../shared/outfit-progress.mjs';
export function statusMessage(order,changedOutfits){
 const pieces=changedOutfits?.length?changedOutfits:outfitProgress(order);
 return pieces.map(piece=>`${piece.description}: ${customerStatus(piece.status)}.`).join('\n')+`\nTracking ID: ${order.tracking}.`;
}
export function invoiceMessage(order,event,publicUrl=''){
 const invoice=order.invoice,money=n=>Number(n||0).toLocaleString('en-IN',{style:'currency',currency:'INR'});
 if(event==='Payment reminder')return `Hello ${order.customer},\n\nA gentle reminder, with our thanks for choosing Anand’s Atelier. Please arrange the remaining payment at your convenience.\n\nTotal amount: ${money(invoice.total)}\nPaid amount: ${money(invoice.paid)}\nBalance amount: ${money(invoice.balance)}\n\nEvery stitch is made with care. Thank you for your trust.\nAnand’s Atelier`;
 return `Hello ${order.customer},\n\nThank you for choosing Anand’s Atelier. Every stitch is crafted with care, just for you.\n\nYour bill is attached.\nInvoice: ${invoice.number}\nTotal amount: ${money(invoice.total)}\nPaid amount: ${money(invoice.paid)}\nBalance amount: ${money(invoice.balance)}\n\nTracking ID: ${order.tracking}${publicUrl?'\nTrack your order: '+publicUrl+'/?track=1&code='+encodeURIComponent(order.tracking):''}\n\nWe look forward to dressing your next special moment.\nAnand’s Atelier`.slice(0,1024);
}
