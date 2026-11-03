import fs from 'node:fs';
import path from 'node:path';
import { hashPin } from './auth.mjs';
import { createInvoice, inrWords } from './invoices.mjs';
const dir = path.resolve(process.env.DATA_DIR || 'data');
fs.mkdirSync(dir, {
  recursive: true
});
const file = path.join(dir, 'atelier.json');
export const db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {
  stores: [],
  employees: [{ id: 'e1', name: process.env.OWNER_NAME || 'Anand', role: 'Owner', store: 'all', pin: process.env.OWNER_PIN || '1234' }],
  orders: [], offers: [], activity: [], messages: [], attendance: []
};
for (const employee of db.employees) {
  if (!employee.pinHash) employee.pinHash = hashPin(employee.pin || '1234');
  delete employee.pin;
}
// Upgrade older records without generating bills for pending quotations.
for(const order of db.orders){order.quotationAmount??=order.amount;order.referenceSubmissions??=[];if(order.status!=='Awaiting approval'&&!order.invoice){const store=db.stores.find(s=>s.id===order.store);if(store)createInvoice(order,store,'Store manager',db)}}
for(const order of db.orders)if(order.invoice&&!order.invoice.amountInWords)order.invoice.amountInWords=inrWords(order.invoice.total);
export const save = () => {
  fs.writeFileSync(file + '.tmp', JSON.stringify(db, null, 2));
  fs.renameSync(file + '.tmp', file);
};
save();
