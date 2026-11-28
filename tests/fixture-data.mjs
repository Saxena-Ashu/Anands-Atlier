import crypto from 'node:crypto';
import {createInvoice} from '../server/invoices.mjs';
const stores = [{
  id: 's1',
  name: 'Banjara Hills',
  address: 'Road No. 12, Hyderabad',
  manager: 'Meera Kapoor'
}, {
  id: 's2',
  name: 'Jubilee Hills',
  address: 'Road No. 36, Hyderabad',
  manager: 'Arjun Mehta'
}, {
  id: 's3',
  name: 'Gachibowli',
  address: 'Financial District, Hyderabad',
  manager: 'Kavya Rao'
}];
const names = ['Ananya Reddy', 'Vikram Malhotra', 'Priya Sharma', 'Rohan Kapoor', 'Ishita Patel', 'Arjun Rao', 'Sneha Iyer', 'Aditya Shah'];
const statuses = ['In stitching', 'Ready for trial', 'Awaiting approval', 'Cutting', 'Ready for delivery', 'In stitching', 'Delivered', 'Awaiting approval'];
const garments = ['Silk bridal blouse', 'Three-piece suit', 'Anarkali set', 'Linen kurta set', 'Designer lehenga', 'Classic formal shirt', 'Silk saree blouse', 'Evening gown'];
export const seed = {
  stores,
  employees: [{
    id: 'e1',
    name: 'Anand',
    role: 'Owner',
    store: 'all'
  }, {
    id: 'e2',
    name: 'Meera Kapoor',
    role: 'Cashier',
    store: 's1'
  }, {
    id: 'e3',
    name: 'Arjun Mehta',
    role: 'Cashier',
    store: 's2'
  }, {
    id: 'e4',
    name: 'Kavya Rao',
    role: 'Cashier',
    store: 's3'
  }, {
    id: 'e5',
    name: 'Ravi Kumar',
    role: 'Tailor',
    store: 's1'
  }, {
    id: 'e6',
    name: 'Fatima Begum',
    role: 'Tailor',
    store: 's1'
  }, {
    id: 'e7',
    name: 'Neha Singh',
    role: 'Sales Staff',
    store: 's1'
  }, {
    id: 'e8',
    name: 'Salim Khan',
    role: 'Tailor',
    store: 's2'
  }, {
    id: 'e9',
    name: 'Lakshmi Devi',
    role: 'Tailor',
    store: 's3'
  }],
  orders: names.map((name, i) => ({
    id: `AT-${1048 - i}`,
    tracking: crypto.randomBytes(8).toString('hex').toUpperCase(),
    customer: name,
    phone: '',
    garment: garments[i],
    store: stores[i % 3].id,
    status: statuses[i],
    amount: [4500, 12500, 6800, 3200, 18000, 2400, 3800, 8500][i],
    paid: [2000, 6000, 0, 1500, 10000, 1000, 3800, 0][i],
    due: `2026-11-${String(4 + i).padStart(2, '0')}`,
    created: '2026-11-03',
    tailor: i === 2 || i === 7 ? '' : i % 3 === 0 ? 'e5' : i % 3 === 1 ? 'e8' : 'e9',
    fabric: ['Customer-provided silk', 'Italian wool', 'Chanderi silk', 'Pure linen'][i % 4],
    notes: '',
    measurements: {
      Chest: 36,
      Waist: 30,
      Shoulder: 14,
      Length: 42
    },
    history: [{
      status: statuses[i],
      at: new Date().toISOString()
    }],
    uploadToken: crypto.randomBytes(20).toString('hex'),
    references: []
  })),
  offers: [],
  activity: [{
    text: 'Ananya’s bridal blouse moved to stitching',
    at: new Date().toISOString()
  }, {
    text: 'New quotation received from Gachibowli',
    at: new Date().toISOString()
  }, {
    text: 'Priya Sharma’s fitting is scheduled for tomorrow',
    at: new Date().toISOString()
  }]
};

// Test fixtures explicitly create their own logins and issued bills. The server
// never manufactures business records while loading a database.
for(const employee of seed.employees)employee.pin='1234';
for(const order of seed.orders)if(order.status!=='Awaiting approval')createInvoice(order,stores.find(store=>store.id===order.store),'Test fixture',seed);
