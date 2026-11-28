import {useLayoutEffect,useRef} from 'react';
import {Brand,Status} from '../components/ui';
import CustomerJourney from '../components/production/CustomerJourney';
import {date} from '../lib/format';
const pageStyles=`
.tracking-public{padding:38px 32px 70px;min-height:100vh}.tracking-public>.brand{margin:0 auto 34px}.tracking-stage{max-width:1400px;margin:0 auto}.tracking-entry{width:510px;max-width:100%;margin:45px auto;background:#fffefa;border:1px solid #e6e1d0;padding:42px;border-radius:14px;box-shadow:0 18px 60px #6b68450a}.tracking-entry h1,.tracking-lookup h1{font:38px/1.15 Georgia,serif;letter-spacing:-1px;margin:12px 0 28px}.tracking-entry .field,.tracking-lookup .field{min-width:0}.tracking-lookup{padding:26px;background:#fffefa;border:1px solid #e6e1d0;border-radius:14px;box-shadow:0 12px 32px #6b684508}.tracking-lookup h1{font-size:29px;margin:5px 0 24px}.tracking-lookup form{margin:0}.tracking-lookup input{width:100%;min-width:0;font-size:13px}.tracking-lookup .primary{font-size:13px;padding:13px 10px}.tracking-lookup .feedback-message{font-size:12px}.tracking-lookup .field>span{font-size:12px}.tracking-lookup .tracking-lookup-caption{font-size:12px;line-height:1.8;margin:-12px 0 22px;color:#a19a79}
.tracking-public .journey-wide{display:grid;grid-template-columns:minmax(230px,.85fr) minmax(340px,1.2fr) minmax(250px,1fr);align-items:start;gap:28px;margin:0}.journey-wide>.journey-left{min-width:0;position:sticky;top:28px}.journey-wide .journey-outfits{margin:24px 0 0}.journey-wide .journey-outfit-options{max-height:440px}.journey-wide>.journey-centre{min-width:0;background:transparent;border:0;box-shadow:none;border-radius:0;padding:28px;animation:tracking-flow-enter .8s .15s both}.journey-wide>.journey-right{min-width:0;position:sticky;top:28px;animation:tracking-art-enter .9s .3s both}.journey-wide .journey-summary{border:0;margin:0;padding:38px 22px;background:linear-gradient(150deg,#f5f0de,#faf8f0);border:1px solid #e6dfc6;border-radius:16px;text-align:center}.journey-wide .journey-single-art{max-width:310px;margin-bottom:22px}.journey-wide .journey-summary h3{font-size:26px}.journey-wide .journey-summary-date time{display:block}.journey-wide .journey-flow-heading{margin:25px 0 22px}.journey-wide .journey-flow-heading h3{font-size:21px}.journey-wide .journey-stage{min-height:100px}.journey-wide .journey-stage-copy strong{font-size:13px}.tracking-order-heading{padding-bottom:20px;border-bottom:1px solid #e9e3d2}.tracking-order-heading .eyebrow{font-size:9px;letter-spacing:2px}.tracking-order-heading h2{font:28px/1.25 Georgia,serif;margin:10px 0 14px;overflow-wrap:anywhere}.tracking-order-heading p{font-size:12px;line-height:1.8;margin:15px 0 0}.journey-wide .journey-outfits-heading>strong{font-size:19px}
.tracking-entry,.tracking-lookup{view-transition-name:tracking-lookup}.journey-left{z-index:3}.journey-wide .journey-centre{animation-duration:1s;animation-delay:.3s}.journey-wide .journey-right{animation-duration:1s;animation-delay:.5s}.journey-wide .journey-outfits{animation:tracking-flow-enter .7s .6s both}.journey-wide .journey-flow-heading{margin-top:0}.journey-right .tracking-order-heading{padding-bottom:22px;margin-bottom:24px}.journey-right .tracking-order-heading h2{font-size:30px}.journey-wide .journey-summary{padding-top:28px}
.journey-wide>.journey-right{view-transition-name:outfit-detail}.journey-wide>.journey-centre{view-transition-name:outfit-flow}
::view-transition-old(outfit-detail){animation:outfit-detail-out .2s ease-in both}::view-transition-new(outfit-detail){animation:outfit-detail-in .45s cubic-bezier(.22,1,.36,1) both}::view-transition-old(outfit-flow){animation:outfit-detail-out .18s ease-in both}::view-transition-new(outfit-flow){animation:outfit-detail-in .4s ease-out both}
@keyframes outfit-detail-out{to{opacity:0;transform:translateY(-8px)}}@keyframes outfit-detail-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
::view-transition-group(tracking-lookup){animation-duration:950ms;animation-timing-function:cubic-bezier(.22,1,.36,1)}::view-transition-old(tracking-lookup),::view-transition-new(tracking-lookup){height:100%;mix-blend-mode:normal}::view-transition-old(root),::view-transition-new(root){animation:none}
@keyframes tracking-flow-enter{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}@keyframes tracking-art-enter{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}
@media(min-width:1500px){.tracking-public.has-result>.brand{margin-bottom:45px}.tracking-public.has-result .journey-wide{gap:36px}}
@media(max-width:1020px){.tracking-public .journey-wide{grid-template-columns:1fr 1.25fr;gap:22px}.journey-wide>.journey-right{grid-column:2;position:static}.journey-wide>.journey-centre{grid-column:2;grid-row:1 / span 2}.journey-wide>.journey-left{position:static}.journey-wide>.journey-right{grid-column:1;grid-row:2}.journey-wide .journey-summary{padding:24px 16px}}
@media(max-width:680px){.tracking-public{padding:28px 16px 45px}.tracking-public>.brand{margin-bottom:26px}.tracking-entry{padding:28px;margin:28px auto}.tracking-entry h1{font-size:32px}.tracking-public .journey-wide{display:flex;flex-direction:column;gap:22px}.journey-wide>.journey-left,.journey-wide>.journey-centre,.journey-wide>.journey-right{width:100%}.journey-wide>.journey-centre{padding:24px}.journey-wide .journey-outfit-options{max-height:280px}.journey-wide .journey-summary{padding:24px}.journey-wide .journey-single-art{max-width:240px}}
.tracking-public .journey-centre,.tracking-public .journey-outfit-options,.tracking-public .journey-summary{scrollbar-width:none!important;-ms-overflow-style:none;scrollbar-gutter:auto!important}
.tracking-public .journey-centre::-webkit-scrollbar,.tracking-public .journey-outfit-options::-webkit-scrollbar,.tracking-public .journey-summary::-webkit-scrollbar{display:none;width:0;height:0}
/* Keep the desktop header and side panels in the viewport. */
@media(min-width:1021px){
 .tracking-public.has-result{height:100dvh;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:24px 32px}
 .tracking-public.has-result>.brand{flex:none;margin:0 auto 24px}
 .tracking-public.has-result .tracking-stage{width:100%;flex:1;min-height:0}
 .tracking-public.has-result .journey-wide{height:100%;min-height:0;align-items:stretch}
 .tracking-public.has-result .journey-left{position:static;min-height:0;display:flex;flex-direction:column;overflow:hidden}
 .tracking-public.has-result .tracking-lookup{flex:none}
 .tracking-public.has-result .journey-outfits{display:flex;flex-direction:column;flex:1;min-height:0;margin-top:20px;margin-bottom:0}
 .tracking-public.has-result .journey-outfits-heading{flex:none}
 .tracking-public.has-result .journey-outfit-options{min-height:0;max-height:none;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;align-content:start}
 .tracking-public.has-result .journey-centre{height:100%;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#c8be98 transparent;scrollbar-gutter:stable}
 .tracking-public.has-result .journey-centre:focus-visible{outline:2px solid #9c9563;outline-offset:-3px}
 .tracking-public.has-result .journey-right{position:static;height:100%;min-height:0;overflow:hidden}
 .tracking-public.has-result .journey-summary{max-height:100%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:24px 22px}
 .tracking-public.has-result .journey-single-art{max-height:clamp(90px,22vh,220px);width:100%;margin-bottom:16px}
 .tracking-public.has-result .tracking-order-heading{padding-bottom:16px;margin-bottom:16px}
 .tracking-public.has-result .journey-summary-date{margin-top:12px}
}
@media(min-width:1021px) and (max-height:760px){
 .tracking-public.has-result{padding:16px 24px}
 .tracking-public.has-result>.brand{margin-bottom:18px}
 .tracking-public.has-result>.brand .sun{width:62px;height:36px;margin-bottom:8px}
 .tracking-public.has-result .tracking-lookup{padding:20px}
 .tracking-public.has-result .tracking-lookup h1{font-size:26px;margin-bottom:20px}
 .tracking-public.has-result .journey-summary{padding:20px}
 .tracking-public.has-result .tracking-order-heading h2{font-size:25px}
 .tracking-public.has-result .tracking-order-heading p{margin-top:10px}
 .tracking-public.has-result .journey-single-art{max-height:140px;margin-bottom:12px}
 .tracking-public.has-result .journey-summary>p{font-size:12px;line-height:1.6}
}
@media(prefers-reduced-motion:reduce){.tracking-public *,.tracking-public *::before,.tracking-public *::after{animation:none!important;transition:none!important}::view-transition-group(tracking-lookup){animation:none!important}}
`;
export default function PublicTrackingPage({trackingLookup,result,trackedCode}){
 const root=useRef(null),entryBounds=useRef(null),hasResult=!!result;
 useLayoutEffect(()=>{
  if(!hasResult){entryBounds.current=root.current?.querySelector('.tracking-entry')?.getBoundingClientRect();return;}
  const lookup=root.current?.querySelector('.tracking-lookup'),previous=entryBounds.current;
  if(lookup&&previous&&!document.startViewTransition&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   const next=lookup.getBoundingClientRect();
   const animation=lookup.animate([{transform:`translate(${previous.left-next.left}px,${previous.top-next.top}px)`,opacity:.75},{transform:'translate(0,0)',opacity:1}],{duration:850,easing:'cubic-bezier(.22,1,.36,1)'});
   return ()=>animation.cancel();
  }
 },[hasResult]);
 const lookup=<><h1>Check order status</h1>{hasResult&&<p className="tracking-lookup-caption">Every detail, every stitch. Follow your outfit here.</p>}{trackingLookup}</>;
 return <><style>{pageStyles}</style><div ref={root} className={'public-shell tracking-public'+(hasResult?' has-result':'')}><Brand/><div className="tracking-stage">{hasResult?<CustomerJourney key={trackedCode} status={result.status} garment={result.garment} outfits={result.outfits} history={result.history} customerView wide trackingPanel={lookup} orderHeader={({selected,status})=><header className="tracking-order-heading"><span className="eyebrow">CRAFTED WITH CARE</span><h2>{selected?.description||result.garment}</h2><Status value={status}/><p>{result.store} · Expected {date(result.due)}</p></header>}/>:<div className="tracking-entry">{lookup}</div>}</div></div></>;
}
