import crypto from 'node:crypto';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
const paymentMethods=['Cash','CC','Current Account','UPI','Bank transfer','Card','Other'];
export function receiveCustomerPayment(order,body,user){
 if(!['Owner','Cashier'].includes(user.role)||(user.role!=='Owner'&&order.store!==user.store))fail('Payment access denied',403);
 if(!order.invoice)fail('Generate the final bill before receiving payment',409);
 if(Object.keys(body).some(key=>!['id','mode','amount','method','reference','requestId','expectedPaid','invoiceRevision'].includes(key)))fail('Invalid payment details');
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId||''))fail('Reopen the payment form to create a payment reference');
 if(!['partial','full'].includes(body.mode)||!paymentMethods.includes(body.method))fail('Select a payment option and payment method');
 const reference=String(body.reference||'').trim().slice(0,200);
 const fingerprint=crypto.createHash('sha256').update(JSON.stringify([body.mode,body.mode==='partial'?Number(body.amount):null,body.method,reference,Number(body.expectedPaid),Number(body.invoiceRevision)])).digest('hex');
 const previous=(order.customerPayments||[]).find(payment=>payment.requestId===body.requestId);
 if(previous){if(previous.fingerprint!==fingerprint)fail('This payment reference was already used for different details. Reopen the form.',409);return {duplicate:true,payment:previous}}
 if(Number(body.invoiceRevision)!==(order.invoice.revision||0)||Number(body.expectedPaid)!==order.paid)fail('This bill or payment balance changed. Refresh the payment details before saving.',409);
 const total=Math.round(order.amount*100),paid=Math.round(order.paid*100),balance=total-paid;
 if(balance<=0)fail('This bill is already fully settled',409);
 let amount=balance;
 if(body.mode==='partial'){
  const value=Number(body.amount);amount=Math.round(value*100);
  if(body.amount==null||String(body.amount).trim()===''||!Number.isFinite(value)||!Number.isSafeInteger(amount)||value<=0||Math.abs(value*100-amount)>1e-7)fail('Enter a payment greater than zero, with up to two decimal places');
 }
 if(amount>balance)fail('Payment cannot exceed the remaining balance');
 const payment={id:crypto.randomUUID(),requestId:body.requestId,fingerprint,amount:amount/100,paidBefore:paid/100,paidAfter:(paid+amount)/100,mode:body.mode,method:body.method,reference,at:new Date().toISOString(),by:user.id};
 order.customerPayments??=[];order.customerPayments.push(payment);order.paid=payment.paidAfter;
 return {duplicate:false,payment};
}
