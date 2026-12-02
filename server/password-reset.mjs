import crypto from 'node:crypto';
export function createPasswordReset({findAccount,sendPassword,savePassword,now=()=>Date.now()}){
 const limits=new Map();
 return async ({id,phone,ip})=>{
  const time=now();for(const [k,v]of limits)if(v.until<=time)limits.delete(k);
  for(const [key,max]of [[`ip:${ip}`,10],[`account:${id}`,3]]){const v=limits.get(key)||{count:0,until:time+3600000};if(v.count>=max)throw Object.assign(new Error('Too many reset requests. Please try again later.'),{status:429});v.count++;limits.set(key,v)}
  const account=findAccount(id,phone);
  const result={ok:true,message:'If the account and registered number match, a temporary password will be sent on WhatsApp.'};
  if(!account)return result;
  const key='cooldown:'+id;
  if(limits.has(key))throw Object.assign(new Error('Please wait one minute before requesting another password.'),{status:429});
  limits.set(key,{count:1,until:time+60000});
  const temporary=crypto.randomBytes(12).toString('base64url');
  await sendPassword(account,temporary);
  await savePassword(account,temporary,new Date(time+15*60000).toISOString());
  return result;
 };
}
