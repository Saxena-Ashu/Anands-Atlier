import crypto from 'node:crypto';
const ones=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const tens=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
function words(n){if(n<20)return ones[n];if(n<100)return tens[Math.floor(n/10)]+(n%10?' '+ones[n%10]:'');for(const [unit,label] of [[10000000,'Crore'],[100000,'Lakh'],[1000,'Thousand'],[100,'Hundred']])if(n>=unit)return words(Math.floor(n/unit))+' '+label+(n%unit?' '+words(n%unit):'');return ''}
export function inrWords(amount){const paise=Math.round(amount*100),rupees=Math.floor(paise/100);return 'Rupees '+(words(rupees)||'Zero')+(paise%100?' and '+words(paise%100)+' Paise':'')+' Only'}
export function createInvoice(order, store, approvedBy, database) {
  const now = new Date().toISOString();
  const year = new Date(now).getUTCFullYear();
  database.invoiceSequences ??= {};
  const previous = order.invoice;
  if (!previous) database.invoiceSequences[year] = (database.invoiceSequences[year] || 0) + 1;
  const number = previous?.number || `AA/${year}/${String(database.invoiceSequences[year]).padStart(5, '0')}`;
  order.invoiceToken ||= crypto.randomBytes(24).toString('hex');
  order.invoice = {
    number, issuedAt: previous?.issuedAt || now, updatedAt: now,
    revision: previous ? previous.revision + 1 : 1,
    quotationNumber: order.id, quotationAmount: order.quotationAmount ?? order.amount,
    seller: { name: 'Anand’s Atelier', store: store.name, address: store.address || '' },
    customer: previous?.customer || { name: order.customer, phone: order.phone || '', address: order.customerAddress || '' },
    items: [{ description: order.garment, detail: order.fabric || '', quantity: 1, unit: 'service', rate: order.amount, amount: order.amount }],
    currency: 'INR', amountInWords: inrWords(order.amount), subtotal: order.amount, total: order.amount,
    paid: order.paid, balance: Math.round((order.amount - order.paid) * 100) / 100,
    dueDate: order.due, deliveryDate: order.due,
    terms: order.invoiceTerms || 'Balance is payable on or before collection. Please quote the invoice number with your payment. Keep this invoice for collection and alterations.',
    approvedBy, tracking: order.tracking
  };
  return order.invoice;
}
