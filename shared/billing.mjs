const fail=message=>{throw Object.assign(Error(message),{status:400})};
export function calculateBill(baseAmount,discountType='none',discountValue=0){
 const base=Number(baseAmount),value=Number(discountValue);
 if(baseAmount==null||String(baseAmount).trim()===''||!Number.isFinite(base)||base<=0||!Number.isSafeInteger(Math.round(base*100))||Math.abs(base*100-Math.round(base*100))>1e-5)fail('Enter a valid bill amount greater than zero with up to two decimal places');
 if(!['none','amount','percent'].includes(discountType)||!Number.isFinite(value)||value<0||Math.abs(value*100-Math.round(value*100))>1e-5)fail('Enter a valid discount with up to two decimal places');
 const gross=Math.round(base*100);
 if(discountType==='percent'&&value>100)fail('Discount percentage cannot exceed 100');
 if(discountType==='none'&&value!==0)fail('Choose a discount type before entering a discount');
 const discountCents=discountType==='percent'?Math.round(gross*value/100):discountType==='amount'?Math.round(value*100):0;
 if(!Number.isSafeInteger(discountCents)||discountCents>=gross)fail('Discount must be less than the bill amount');
 return {billingBaseAmount:gross/100,discount:{type:discountType,value,amount:discountCents/100},amount:(gross-discountCents)/100};
}
