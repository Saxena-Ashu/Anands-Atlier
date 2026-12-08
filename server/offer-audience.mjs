import {whatsappNumber} from './whatsapp/number.mjs';

export function offerRecipients(orders,offer,user){
  const recipients=new Map();
  for(const order of orders){
    if(user.role!=='Owner'&&order.store!==user.store)continue;
    if(offer.store!=='all'&&order.store!==offer.store)continue;
    const to=whatsappNumber(order.phone);
    if(to&&!recipients.has(to))recipients.set(to,order);
  }
  return recipients;
}
