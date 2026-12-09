import {useEffect,useRef} from 'react';
import { stages } from '../lib/format';
export function Icon({
  name,
  size = 20
}) {
  const p = {
    panel: 'M3 4h18v16H3zM9 4v16',
    edit: 'M16 3l5 5M4 20l4-1L21 6l-4-4L4 15z',
    trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    orders: 'M5 4h14v17H5zM9 2h6v5H9zM9 12h6m-6 4h4',
    scissors: 'M8 8 21 21M8 16 21 3M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    users: 'M12 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5',
    bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 7h6m-6 4h6m-6 4h3',
    store: 'M3 9 5 3h14l2 6M3 9c0 4 4 4 5 1 1 3 6 3 7 0 1 3 6 3 6-1M5 12v9h14v-9M9 21v-6h6v6',
    tag: 'M3 3h8l10 10-8 8L3 11zM7 7h1',
    settings: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M9 3l1-1h4l1 3 3 1 3 3-1 3 1 3-3 3-3 1-1 3h-4l-1-3-3-1-3-3 1-3-1-3 3-3 3-1z',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
    bell: 'M5 17h14l-2-3V9A5 5 0 0 0 7 9v5zM10 21h4',
    arrow: 'M4 12h16m-5-5 5 5-5 5',
    chevron: 'm9 5 7 7-7 7',
    down: 'm6 9 6 6 6-6',
    plus: 'M12 5v14M5 12h14',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
    check: 'm5 12 4 4L19 6',
    wallet: 'M3 5h18v15H3zM3 7V4l14-2v3m-1 7h5v4h-5z',
    whatsapp: 'M21 11a9 9 0 0 1-13 9l-5 1 1-5A9 9 0 1 1 21 11ZM8 7c-2 4 5 11 8 7l-3-2-1 1-2-2 1-1z',
    logout: 'M10 3H4v18h6m-2-9h13m-4-4 4 4-4 4',
    close: 'm6 6 12 12M6 18 18 6',
    link: 'm10 7 3-3a5 5 0 0 1 7 7l-3 3M14 17l-3 3a5 5 0 0 1-7-7l3-3m1 6 8-8'
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={p[name] || p.grid} /></svg>;
}
export function Brand() {
  return <div className="brand"><img className="brand-logo" src="/brand/anands-atelier-logo.svg" alt="Anand’s Atelier" width="1190" height="455"/><img className="brand-mark" src="/brand/anands-atelier-mark.svg" alt="Anand’s Atelier" width="745" height="325"/><span>THE ART OF A PERFECT FIT</span></div>;
}
export function Status({
  value
}) {
  const index=stages.indexOf(value==='Closed'?'Delivered':value),tone=index>1?index-1:index;
  return <span className={'status status-' + tone}><i />{value}</span>;
}
export function Modal({
  title,
  children,
  onClose,
  wide,
  className = ''
}) {
  const dialogRef=useRef(null), closeRef=useRef(onClose);
  useEffect(()=>{closeRef.current=onClose},[onClose]);
  useEffect(()=>{const previous=document.activeElement;const overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialogRef.current?.querySelector('button,input,select,textarea,a[href]')?.focus();const listener=e=>{if(e.key==='Escape')closeRef.current();if(e.key==='Tab'){const nodes=[...dialogRef.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')].filter(node=>node.getClientRects().length>0);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}};document.addEventListener('keydown',listener);return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',listener);previous?.focus()}},[]);
  return <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}><section ref={dialogRef} role="dialog" aria-modal="true" aria-label={title} className={'modal ' + (wide ? 'wide' : '') + ' ' + className}><header><div><span className="eyebrow">ANAND’S ATELIER</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></header>{children}</section></div>;
}
export function Field({
  label,
  children,
  ...props
}) {
  return <label className="field"><span>{label}</span>{children || <input {...props} />}</label>;
}
const sharedStyles = `
.order-tabs {
  display:flex;
  gap:22px;
  align-items:center;
  padding:0 20px;
  border-bottom:1px solid #eae8df;
  overflow:auto;
  white-space:nowrap}
.order-tabs button {
  font-size:11px;
  padding:12px 0 14px;
  color:#909282;
  border-bottom:2px solid transparent;
  display:flex;
  align-items:center;
  gap:6px}
.order-tabs .selected {
  color:#8c8450;
  border-color:#9c9563}
.order-tabs button span {
  font-size:11px;
  background:#eeedde;
  padding:2px 5px;
  border-radius:4px}
.order-tabs .tab-search {
  margin-left:auto}
.table-footer {
  border-top:1px solid #eeece3;
  display:flex;
  justify-content:space-between;
  padding:13px 20px;
  font-size:11px;
  color:#a0a191}
.table-footer>span:last-child {
  display:flex;
  align-items:center;
  gap:5px}

@media(max-width:1200px) {
  .order-tabs {
  gap:17px}
}

@media(max-width:700px) {
  .order-tabs {
  padding-inline:17px;
  gap:19px}
.order-tabs button {
  font-size:11px}
}
.primary,.secondary,.whatsapp-button {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  border-radius:5px;
  padding:11px 15px;
  font-size:14px;
  white-space:nowrap}
.whatsapp-button {
  color:#738d69;
  background:#f0f5ed;
  border:1px solid #dfe8d9;
  padding:8px 11px;
  font-size:11px}
.whatsapp-button:hover {
  background:#e5eddf}
td .whatsapp-button {
  margin-left:12px}
.art-0 {
  background:linear-gradient(135deg,#eeecdf,#d9d8be);
  color:#8c8862}
.art-1 {
  background:linear-gradient(135deg,#eee6de,#d9cabb);
  color:#a18b71}
.art-2 {
  background:linear-gradient(135deg,#e5e9de,#cbd3bd);
  color:#839271}
`;
export function SharedStyles() {
  return <style>{sharedStyles + `
html body, body *{color:#9c9563 !important}
@media screen{html body .main-shell>main,html body .dev-content,html body .public-shell{padding-bottom:80px}}
@media screen and (max-width:600px){html body .main-shell>main,html body .dev-content,html body .public-shell{padding-bottom:56px}}

body .primary,body .nav-item.active,body .avatar{background:#edeadd !important;color:#9c9563 !important}
body input::placeholder,body textarea::placeholder{color:#9c9563;opacity:.75}
html body .error,html body .error *,html body .registered-phone-error{color:#b63730!important}
html body select:is(.store-select,.analytics-select){appearance:none;-webkit-appearance:none;padding-right:44px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239c9563' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 16px center!important;background-size:16px 16px!important}
@media(forced-colors:active){html body select:is(.store-select,.analytics-select){appearance:auto;background-image:none!important}}

`}</style>;
}
