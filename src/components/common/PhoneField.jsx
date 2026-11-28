import {useEffect,useId,useRef,useState} from 'react';
import {parseRegisteredPhone,splitRegisteredPhone,phoneCountries,countryCallingCode,phoneExample} from '../../../shared/phone.mjs';
import Select from './Select';
const names=new Intl.DisplayNames(['en'],{type:'region'});
const countries=phoneCountries.map(code=>({code,name:names.of(code),callingCode:countryCallingCode(code)})).sort((a,b)=>a.name.localeCompare(b.name));
const styles=`
.registered-phone-field{display:grid;gap:8px;margin-bottom:18px;min-width:0}.registered-phone-label{font-size:13px}.registered-phone-controls{display:grid;grid-template-columns:minmax(150px,.9fr) minmax(0,1.4fr);gap:10px;min-width:0}
html body .registered-phone-controls select,html body .registered-phone-controls input{width:100%;min-width:0;box-sizing:border-box;border:1px solid #dedbc9;border-radius:7px;background-color:#fffdf8;padding:12px 14px;font:inherit;min-height:44px;margin:0}
.registered-phone-hint{font-size:12px;line-height:1.5;margin:0}.registered-phone-error{color:#b43d35!important;font-size:12px;line-height:1.5;margin:0}.registered-phone-field input[aria-invalid="true"]{border-color:#cc746b!important}
@media(max-width:460px){.registered-phone-controls{grid-template-columns:1fr;gap:8px}}
`;
export default function PhoneField({label='Registered WhatsApp number',name='phone',defaultValue='',required=false,disabled=false,onValueChange,inputProps={}}){
 const [initial]=useState(()=>splitRegisteredPhone(defaultValue)),[country,setCountry]=useState(initial.country),[national,setNational]=useState(initial.national),[touched,setTouched]=useState(false);
 const input=useRef(null),id=useId(),phone=parseRegisteredPhone(national,country);
 const countryName=names.of(country),callingCode=countryCallingCode(country);
 const error=national.trim()&&!phone?`Enter a valid ${countryName} phone number without the +${callingCode} country code.`:required&&!national.trim()?'Enter your registered WhatsApp number.':'';
 useEffect(()=>{input.current?.setCustomValidity(error)},[error]);
 function change(value){
  onValueChange?.(value);
  if(value.trim().startsWith('+')){
   const parsed=parseRegisteredPhone(value);
   if(parsed){setCountry(parsed.country);setNational(parsed.nationalNumber);return}
  }
  setNational(value);
 }
 return <div className="registered-phone-field"><style>{styles}</style><span id={`${id}-label`} className="registered-phone-label">{label}{required?' *':''}</span><div className="registered-phone-controls" role="group" aria-labelledby={`${id}-label`}><Select aria-label={`${label} country code`} value={country} disabled={disabled} onChange={e=>{setCountry(e.target.value);setTouched(true)}}>{countries.map(c=><option key={c.code} value={c.code} data-search={c.name}>+{c.callingCode} · {c.name}</option>)}</Select><input {...inputProps} ref={input} type="tel" inputMode="tel" autoComplete="tel-national" aria-label={label} aria-describedby={`${id}-hint${touched&&error?' '+id+'-error':''}`} aria-invalid={touched&&!!error} value={national} onChange={e=>change(e.target.value)} onBlur={()=>setTouched(true)} onInvalid={()=>setTouched(true)} required={required} disabled={disabled} maxLength={30} placeholder={phoneExample(country)||'Phone number'}/><input type="hidden" name={name} disabled={disabled} value={phone?.number||''}/></div><p id={`${id}-hint`} className="registered-phone-hint">{phone?`Full number: ${phone.international}`:`Country code +${callingCode} is added automatically.`}</p>{touched&&error&&<p id={`${id}-error`} className="registered-phone-error" role="alert">{error}</p>}</div>;
}
