import {useId,useState} from 'react';
import {customerMatches} from '../../lib/customer-directory';
import PhoneField from '../common/PhoneField';
import {Field,Icon} from '../ui';
export const customerLookupStyles=`
.quotation-with-customers{display:grid;grid-template-columns:235px minmax(0,1fr);gap:24px;align-items:start}.modal.quotation-editor-modal:has(.quotation-with-customers){width:1360px}.quotation-editor-content{min-width:0}.quote-customer-sidebar{position:sticky;top:0;border:1px solid #e4dcc6;background:#faf7ec;border-radius:12px;padding:18px}.quote-customer-sidebar h3{font:22px Georgia,serif;margin:0 0 9px}.quote-customer-sidebar>p{font-size:12px;line-height:1.7;margin-bottom:14px}.quote-customer-search{position:relative;margin-bottom:12px}.quote-customer-search svg{position:absolute;left:10px;top:12px}.quote-customer-search input{width:100%;min-width:0;padding:11px 10px 11px 33px;border:1px solid #dfd6bb;border-radius:7px;background:#fffdf8;font:12px Arial}.quote-customer-toggle{display:flex;align-items:center;gap:7px;font-size:11px;margin:12px 0}.quote-customer-toggle input{width:14px;height:14px;accent-color:#8b8250}.quote-customer-choices{max-height:480px;overflow:auto;scrollbar-width:none;overscroll-behavior:contain;display:grid;gap:8px}.quote-customer-choices::-webkit-scrollbar{display:none}.quote-customer-choice{text-align:left;display:block;width:100%;padding:13px 10px;border:1px solid #e5ddc7;border-radius:7px;background:#fffdf8}.quote-customer-choice:hover,.quote-customer-choice[aria-pressed="true"]{background:#eee8d4;border-color:#b9ac7d}.quote-customer-choice strong{display:block;font-size:12px;line-height:1.5;overflow-wrap:anywhere}.quote-customer-choice small{display:block;font-size:10px;line-height:1.6;margin-top:4px;overflow-wrap:anywhere}.quote-customer-choice .quote-customer-count{font-size:9px;letter-spacing:.3px}.quote-customer-none{padding:18px 0;font-size:12px;line-height:1.8}.quote-customer-applied{display:flex;align-items:center;gap:8px;padding:12px 14px;border:1px solid #e2d7b7;background:#f3eedc;border-radius:7px;font-size:12px;margin-bottom:16px}.quote-customer-applied span{flex:1}.quote-customer-applied button{font-size:11px;text-decoration:underline}.customer-lookup-field{position:relative;min-width:0}.customer-lookup-options{position:absolute;z-index:45;left:0;right:0;top:100%;margin-top:5px;max-height:230px;overflow:auto;overscroll-behavior:contain;background:#fffdf8;border:1px solid #cfc298;border-radius:8px;padding:5px;box-shadow:0 10px 25px #5e542122}.customer-lookup-options button{display:block;width:100%;text-align:left;padding:10px 11px;border-radius:5px;background:transparent;border:0;font-size:12px}.customer-lookup-options button[aria-selected="true"],.customer-lookup-options button:hover{background:#f0ead7}.customer-lookup-options strong{display:block;font-size:12px;line-height:1.5}.customer-lookup-options small{display:block;font-size:10px;line-height:1.6;margin-top:3px;overflow-wrap:anywhere}.customer-lookup-field .field{margin-bottom:0!important}.customer-lookup-field{margin-bottom:13px}.customer-lookup-options-empty{font-size:11px;padding:11px}
.modal.quotation-editor-modal:has(.quotation-with-customers){height:calc(100dvh - 56px);max-height:calc(100dvh - 56px);display:flex;flex-direction:column;overflow:hidden!important}
.modal.quotation-editor-modal:has(.quotation-with-customers)>header{flex:none;margin-bottom:22px}
.modal.quotation-editor-modal .quotation-with-customers{flex:1;min-height:0;align-items:stretch;overflow:hidden}
.quotation-with-customers>.quote-customer-sidebar{position:static;min-height:0;height:100%;display:flex;flex-direction:column;overflow:hidden}
.quote-customer-sidebar>h3,.quote-customer-sidebar>p,.quote-customer-sidebar>.quote-customer-search,.quote-customer-sidebar>.quote-customer-toggle{flex:none}
.quotation-with-customers .quote-customer-choices{flex:1;min-height:0;max-height:none;overflow-y:auto;align-content:start}
.quotation-with-customers>.quotation-editor-content{min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding-right:6px}
.quotation-with-customers>.quotation-editor-content::-webkit-scrollbar{display:none}
.quotation-with-customers .quotation-editor-tabs{position:sticky;top:0;z-index:20;background:#f1eddf}
.quote-customer-choices:focus-visible,.quotation-editor-content:focus-visible{outline:2px solid #9c9563;outline-offset:-2px}
@media(max-width:1000px){.quotation-with-customers{grid-template-columns:1fr;grid-template-rows:minmax(190px,.45fr) minmax(0,1fr);gap:18px}.quote-customer-sidebar{position:static;padding:14px}.quote-customer-sidebar>p{display:none}.quote-customer-sidebar h3{font-size:20px}.quote-customer-toggle{margin:8px 0}.quote-customer-search{margin-bottom:0}.quote-customer-choices{grid-template-columns:repeat(auto-fit,minmax(180px,1fr));max-height:210px}.quote-customer-sidebar>p{margin-bottom:10px}.quote-customer-search{max-width:360px}}

@media screen and (max-width:600px){
 .overlay .modal.quotation-editor-modal:has(.quotation-with-customers){height:calc(100dvh - 16px);max-height:calc(100dvh - 16px)}
 .modal.quotation-editor-modal .quotation-with-customers{grid-template-rows:185px minmax(0,1fr);gap:12px}
 .quotation-with-customers>.quote-customer-sidebar{padding:12px}
 .quote-customer-sidebar h3{font-size:19px;margin-bottom:8px}
 .quotation-with-customers .quote-customer-choices{display:flex;overflow-x:auto;overflow-y:hidden;gap:8px;padding-top:9px}
 .quotation-with-customers .quote-customer-choice{flex:0 0 190px;overflow-y:auto;padding:10px;scrollbar-width:none}
 .quote-customer-choice strong{font-size:13px}
 .quote-customer-choice small{font-size:11px}
 .quote-customer-applied{flex-wrap:wrap;line-height:1.6}
 .quote-customer-applied span{min-width:130px}
 .quote-customer-applied button{min-height:44px}
 .customer-lookup-options button{min-height:44px}
}
`;
export function CustomerSidebar({customers,onSelect,selectedId,scopeLabel='All stores'}){
 const [query,setQuery]=useState('');
 const matches=customerMatches(customers,query);
 return <aside className="quote-customer-sidebar" aria-label="Existing customers"><h3>Customers</h3><p>{scopeLabel} · Select a returning customer to fill their details.</p><div className="quote-customer-search"><Icon name="search" size={14}/><input aria-label="Search existing customers" placeholder="Name, contact or address" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="quote-customer-choices" role="region" aria-label="Customer list" tabIndex={0}>{matches.length?matches.map(customer=><button type="button" className="quote-customer-choice" key={customer.id} aria-pressed={selectedId===customer.id} onClick={()=>onSelect(customer)}><strong>{customer.name}</strong><small>{customer.phone}</small>{customer.address&&<small>{customer.address}</small>}<small>{customer.storeNames?.join(' · ')}</small><small className="quote-customer-count">{customer.activeOrders} active · {customer.orders} total orders</small></button>):<p className="quote-customer-none">No customers found. You can enter a new customer’s details in the quotation.</p>}</div></aside>;
}
export function CustomerLookupField({kind,label,name,value,onChange,customers,onSelect,phoneValue,phoneRevision,...props}){
 const id=useId(),[open,setOpen]=useState(false),[active,setActive]=useState(0);
 const matches=customerMatches(customers,value,kind).slice(0,6);
 const choose=customer=>{onSelect(customer);setOpen(false);setActive(0)};
 const events={role:'combobox','aria-autocomplete':'list','aria-expanded':open&&matches.length>0,'aria-controls':open?`${id}-options`:undefined,'aria-activedescendant':open&&matches[active]?`${id}-option-${active}`:undefined,onFocus:()=>{setOpen(true);setActive(0)},onKeyDown:e=>{
  if(e.key==='Escape'){setOpen(false);return}
  if((e.key==='ArrowDown'||e.key==='ArrowUp')&&matches.length){e.preventDefault();setOpen(true);setActive(i=>(i+(e.key==='ArrowDown'?1:matches.length-1))%matches.length)}
  if(e.key==='Enter'&&open&&matches[active]){e.preventDefault();choose(matches[active])}
 }};
 return <div className="customer-lookup-field" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>{kind==='phone'?<PhoneField key={phoneRevision} label={label} name={name} defaultValue={phoneValue} {...props} onValueChange={value=>{onChange(value);setOpen(true);setActive(0)}} inputProps={events}/>:<Field label={label} name={name} value={value} {...props} autoComplete="off" {...events} onChange={e=>{onChange(e.target.value);setOpen(true);setActive(0)}}/>}{open&&matches.length>0&&<div className="customer-lookup-options" id={`${id}-options`} role="listbox" aria-label="Existing customer suggestions">{matches.map((customer,index)=><button type="button" role="option" id={`${id}-option-${index}`} aria-selected={index===active} key={customer.id} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(customer)}><strong>{customer.name}</strong><small>{customer.phone}{customer.address?' · '+customer.address:''}</small></button>)}</div>}</div>;
}
