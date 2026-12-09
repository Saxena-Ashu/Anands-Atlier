import {invoicePdf} from './invoice-pdf.mjs';
import {invoiceMessage} from './notification-text.mjs';

export async function invoiceNotification(order,event,publicUrl='',renderPdf=invoicePdf){
 if(!order?.invoice)throw Error('No issued invoice exists for this message.');
 const caption=invoiceMessage(order,event,publicUrl);
 if(event==='Payment reminder')return {caption};
 const pdf=await renderPdf(order.invoice);
 if(!Buffer.isBuffer(pdf)||pdf.subarray(0,5).toString()!=='%PDF-')throw Error('The invoice renderer did not produce a valid PDF.');
 return {caption,document:{base64:pdf.toString('base64'),mimetype:'application/pdf',filename:'Anands-Atelier-'+order.invoice.number.replace(/[^a-z0-9_-]/gi,'-')+'.pdf'}};
}
