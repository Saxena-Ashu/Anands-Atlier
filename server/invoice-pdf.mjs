import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const money = value => Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const date = value => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value));

export async function invoicePdf(invoice) {
  const executablePath = [
    process.env.INVOICE_CHROME_PATH, process.env.OPENWA_CHROME_PATH,
    path.join(process.env.ProgramFiles || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)', 'Microsoft/Edge/Application/msedge.exe')
  ].find(candidate => candidate && fs.existsSync(candidate));
  if (!executablePath) throw new Error('Set INVOICE_CHROME_PATH to an installed Chrome or Edge executable.');
  const browser = await puppeteer.launch({ executablePath, headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
      body{font:14px Arial,sans-serif;color:#30382e;margin:0}
      header{display:flex;justify-content:space-between;border-bottom:2px solid #9c9563;padding-bottom:24px}
      h1,h2{font-family:Georgia,serif;color:#756f48;margin:0 0 12px}
      p{line-height:1.6;margin:4px 0;overflow-wrap:anywhere}
      .parties{display:grid;grid-template-columns:1fr 1fr;gap:25px;margin:28px 0}
      .label{font-size:12px;color:#756f48;font-weight:bold}
      table{width:100%;border-collapse:collapse;margin:24px 0}
      th,td{text-align:left;padding:12px;border-bottom:1px solid #dfdac8}
      th{background:#eeebdd}td:last-child,th:last-child{text-align:right}
      tr,.totals{break-inside:avoid}
      .totals{margin-left:auto;width:48%}.totals p{display:flex;justify-content:space-between;gap:12px}
      .balance{background:#eeebdd;padding:10px;font-weight:bold}
      footer{margin-top:28px;border-top:1px solid #dfdac8;padding-top:14px}
      .address{white-space:pre-line}
      </style><header><div><h1>Anand’s Atelier</h1><p>${escape(invoice.seller.store)}</p></div>
      <div><h2>INVOICE</h2><p>${escape(invoice.number)}</p><p>${date(invoice.issuedAt)}</p></div></header>
      <div class="parties"><section><div class="label">FROM</div><p>${escape(invoice.seller.name)}</p><p class="address">${escape(invoice.seller.address)}</p></section>
      <section><div class="label">BILL TO</div><p>${escape(invoice.customer.name)}</p><p>${escape(invoice.customer.phone)}</p><p class="address">${escape(invoice.customer.address)}</p></section></div>
      <p>Order ${escape(invoice.quotationNumber)} · Payment due ${date(invoice.dueDate)}</p>
      <table><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>${invoice.items.map(item => `<tr><td>${escape(item.description)}<br>${escape(item.detail)}</td><td>${escape(item.quantity)}</td><td>${money(item.rate)}</td><td>${money(item.amount)}</td></tr>`).join('')}</tbody></table>
      <div class="totals"><p><span>Total</span><strong>${money(invoice.total)}</strong></p><p><span>Payment received</span><strong>${money(invoice.paid)}</strong></p>
      <p class="balance"><span>Balance due</span><strong>${money(invoice.balance)}</strong></p></div>
      <footer><p><strong>${escape(invoice.amountInWords)}</strong></p><p>${escape(invoice.terms)}</p><p>Authorised by ${escape(invoice.approvedBy)}</p></footer></html>`);
    return Buffer.from(await page.pdf({ format: 'A4', printBackground: true, margin: { top: '16mm', right: '16mm', bottom: '16mm', left: '16mm' } }));
  } finally {
    await browser.close();
  }
}
