import libphonenumber from 'google-libphonenumber';
const phoneUtil=libphonenumber.PhoneNumberUtil.getInstance();
export const phoneCountries=phoneUtil.getSupportedRegions();
export const countryCallingCode=country=>String(phoneUtil.getCountryCodeForRegion(country));
function readPhone(value,country){
 const text=String(value??'').trim();
 if(!text||!/^\+?[\d\s()-]+$/.test(text))return;
 const digits=text.replace(/\D/g,'');
 const input=country||text.startsWith('+')?text:/^[6-9]\d{9}$/.test(digits)?text:'+'+digits;
 try{return phoneUtil.parse(input,country||'IN')}catch{return}
}
function details(phone){return {country:phoneUtil.getRegionCodeForNumber(phone),nationalNumber:phoneUtil.getNationalSignificantNumber(phone),number:phoneUtil.format(phone,libphonenumber.PhoneNumberFormat.E164),international:phoneUtil.format(phone,libphonenumber.PhoneNumberFormat.INTERNATIONAL)}}
export function parseRegisteredPhone(value,country){
 const phone=readPhone(value,country);
 if(!phone||!phoneUtil.isPossibleNumber(phone)||!phoneUtil.isValidNumber(phone))return;
 if(country&&!phoneUtil.isValidNumberForRegion(phone,country))return;
 const result=details(phone);return phoneCountries.includes(result.country)?result:undefined;
}
export function registeredPhoneNumber(value){return parseRegisteredPhone(value)?.number.slice(1)||''}
export function splitRegisteredPhone(value){
 const phone=readPhone(value),result=phone?details(phone):null;
 return {country:result&&phoneCountries.includes(result.country)?result.country:'IN',national:result?.nationalNumber||String(value||'')};
}
export function phoneExample(country){
 const phone=phoneUtil.getExampleNumberForType(country,libphonenumber.PhoneNumberType.MOBILE);
 return phone?phoneUtil.getNationalSignificantNumber(phone):'';
}
