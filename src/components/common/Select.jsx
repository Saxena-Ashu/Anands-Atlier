import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';

const styles=`
html body select.atelier-select{appearance:none;-webkit-appearance:none;cursor:pointer;padding-right:44px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%239c9563' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 16px center!important;background-size:16px 16px!important}
html body select.atelier-select:disabled{cursor:not-allowed;opacity:.55}
.atelier-select-menu{position:fixed;z-index:10000;box-sizing:border-box;padding:6px;background:#fffdf8;border:1px solid #ded7be;border-radius:12px;box-shadow:0 12px 36px #4e492324;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#d3ccb1 transparent;font-family:Arial,sans-serif}
html body .atelier-select-option{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:12px 14px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1.45;white-space:normal;overflow-wrap:anywhere;min-height:44px;box-sizing:border-box}
html body .atelier-select-option[aria-selected="true"]{background:#ede9d8;font-weight:600}
html body .atelier-select-option[data-active="true"]{background:#f1eddf;box-shadow:inset 0 0 0 1px #d9d1b4}
html body .atelier-select-option[aria-disabled="true"]{opacity:.45;cursor:not-allowed}
.atelier-select-option svg{width:17px;height:17px;flex-shrink:0}
.atelier-select-empty{padding:14px;font-size:14px}
@media(prefers-reduced-motion:no-preference){.atelier-select-menu{animation:atelier-menu-in .12s ease-out}@keyframes atelier-menu-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}}
`;

// Keep a real select for labels, required validation, FormData and existing styles.
// Only the open menu is replaced, so all form and filter handlers remain intact.
export default function Select({children,className='',onChange,onKeyDown,onBlur,disabled,...props}){
 const control=useRef(null),menu=useRef(null),search=useRef({text:'',at:0});
 const id=useId(),[popup,setPopup]=useState(null);
 function open(query=''){
  if(disabled)return;
  search.current={text:query,at:Date.now()};
  const node=control.current,options=Array.from(node.options,o=>({value:o.value,label:o.label,search:o.dataset.search||o.label,disabled:o.disabled||o.parentElement.disabled}));
  const rect=node.getBoundingClientRect(),spaceBelow=innerHeight-rect.bottom-12,spaceAbove=rect.top-12;
  const above=spaceBelow<Math.min(240,options.length*48+14)&&spaceAbove>spaceBelow;
  const maxHeight=Math.max(60,Math.min(300,above?spaceAbove:spaceBelow));
  const width=Math.min(Math.max(rect.width,200),innerWidth-24);
  const match=query?options.findIndex(o=>!o.disabled&&o.search.toLowerCase().startsWith(query.toLowerCase())):-1;
  setPopup({options,selected:node.value,label:props['aria-label']||node.labels?.[0]?.textContent||'Choose an option',active:match>=0?match:Math.max(0,node.selectedIndex),position:{left:Math.max(12,Math.min(rect.left,innerWidth-width-12)),width,maxHeight,...(above?{bottom:innerHeight-rect.top+6}:{top:rect.bottom+6})}});
  node.focus();
 }
 function choose(index){
  const option=popup?.options[index];if(!option||option.disabled)return;
  const node=control.current;node.value=option.value;
  onChange?.({target:node,currentTarget:node,type:'change'});
  setPopup(null);node.focus();
 }
 function keydown(event){
  onKeyDown?.(event);if(event.defaultPrevented||native)return;
  if(event.key==='Escape'&&popup){event.preventDefault();event.stopPropagation();setPopup(null);return}
  if(event.key==='Tab'){setPopup(null);return}
  if(event.key===' '&&popup&&search.current.text&&Date.now()-search.current.at<700){event.preventDefault();search.current={text:search.current.text+' ',at:Date.now()};return}
  if(['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(event.key)){
   event.preventDefault();event.stopPropagation();
   if(!popup){open();return}
   if(event.key==='Enter'||event.key===' '){choose(popup.active);return}
   const enabled=popup.options.map((o,i)=>o.disabled?-1:i).filter(i=>i>=0);
   const current=enabled.indexOf(popup.active),next=event.key==='Home'?enabled[0]:event.key==='End'?enabled.at(-1):enabled[Math.max(0,Math.min(enabled.length-1,current+(event.key==='ArrowDown'?1:-1)))];
   if(next!==undefined)setPopup({...popup,active:next});return;
  }
  if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
   event.preventDefault();const now=Date.now();search.current={text:now-search.current.at<700?search.current.text+event.key:event.key,at:now};
   if(!popup){open(search.current.text);return}
   const query=search.current.text.toLowerCase();const index=popup.options.findIndex(o=>!o.disabled&&o.search.toLowerCase().startsWith(query));if(index>=0)setPopup({...popup,active:index});
  }
 }
 const native=typeof window!=='undefined'&&window.matchMedia('(any-pointer: coarse)').matches;
 const isOpen=!!popup;
 useEffect(()=>{
  if(!isOpen)return;
  const outside=e=>{if(!control.current?.contains(e.target)&&!menu.current?.contains(e.target))setPopup(null)};
  const scroll=e=>{if(!menu.current?.contains(e.target))setPopup(null)};
  const close=()=>setPopup(null);
  document.addEventListener('pointerdown',outside);window.addEventListener('scroll',scroll,true);window.addEventListener('resize',close);
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',close)};
 },[isOpen]);
 const active=popup?.active;
 useEffect(()=>{if(active!==undefined)menu.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({block:'nearest'})},[active]);
 return <><style>{styles}</style><select {...props} ref={control} disabled={disabled} className={'atelier-select '+className} aria-expanded={isOpen} aria-controls={isOpen?id:undefined} aria-activedescendant={isOpen?`${id}-${popup.active}`:undefined} onMouseDown={e=>{if(!native)e.preventDefault()}} onClick={e=>{if(native)return;e.preventDefault();if(popup)setPopup(null);else open()}} onKeyDown={keydown} onBlur={e=>{setPopup(null);onBlur?.(e)}} onChange={onChange}>{children}</select>{popup&&createPortal(<div ref={menu} id={id} role="listbox" aria-label={popup.label} className="atelier-select-menu" style={popup.position} onMouseDown={e=>e.preventDefault()}>{popup.options.length?popup.options.map((option,index)=><div key={index} id={`${id}-${index}`} role="option" aria-selected={option.value===popup.selected} aria-disabled={option.disabled||undefined} data-index={index} data-active={index===popup.active} className="atelier-select-option" onPointerMove={()=>{if(!option.disabled&&index!==popup.active)setPopup({...popup,active:index})}} onClick={()=>choose(index)}><span>{option.label}</span>{option.value===popup.selected&&<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>}</div>):<div className="atelier-select-empty">No options available</div>}</div>,document.body)}</>;
}
