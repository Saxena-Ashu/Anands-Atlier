import {createPortal} from 'react-dom';
const styles=`
html body .feedback-message{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;margin:14px 0;border:1px solid;border-radius:10px;font-size:14px;line-height:1.6;overflow-wrap:anywhere}
html body .feedback-error,html body .feedback-error *{color:#b63730!important}html body .feedback-success,html body .feedback-success *{color:#247249!important}
html body .feedback-message.feedback-error{background:#fff2f0;border-color:#edc4bf}html body .feedback-message.feedback-success{background:#f0f9f3;border-color:#c5e4cf}
.feedback-icon{width:32px;height:32px;flex:0 0 auto;overflow:visible}.feedback-message .feedback-icon{width:26px;height:26px;margin-top:1px}.feedback-message>span{align-self:center}
html body .feedback-toast{position:fixed;z-index:20000;right:24px;bottom:24px;display:flex;align-items:center;gap:14px;width:min(410px,calc(100vw - 32px));box-sizing:border-box;padding:20px 18px;background:#fffdf9;border:1px solid;border-radius:16px;box-shadow:0 12px 40px #30261b26;font-family:Arial,sans-serif;animation:feedback-arrive .22s ease-out}
html body .feedback-toast.feedback-error{border-color:#edc4bf;border-left:4px solid #c33e35}html body .feedback-toast.feedback-success{border-color:#c5e4cf;border-left:4px solid #55bc83}
.feedback-toast .feedback-icon{width:58px;height:58px}.feedback-toast-copy{flex:1;min-width:0}.feedback-toast-copy strong{display:block;font-size:15px;line-height:1.4;margin-bottom:5px}.feedback-toast-copy p{font-size:13px;line-height:1.55;margin:0;overflow-wrap:anywhere}
html body .feedback-dismiss{align-self:flex-start;display:grid;place-items:center;flex-shrink:0;width:28px;height:28px;border:0;border-radius:7px;background:transparent;cursor:pointer;padding:4px}.feedback-dismiss:hover{background:#9c956314}.feedback-dismiss:focus-visible{outline:2px solid currentColor;outline-offset:2px}.feedback-dismiss svg{width:16px;height:16px}
.feedback-symbol{transform-origin:50% 50%;animation:feedback-pop .35s ease-out}.feedback-check{stroke-dasharray:42;stroke-dashoffset:0;animation:feedback-draw .45s ease-out}.feedback-ray{transform-origin:50% 50%;animation:feedback-rays .45s ease-out}
@keyframes feedback-arrive{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}@keyframes feedback-pop{0%{transform:scale(.7)}70%{transform:scale(1.06)}100%{transform:scale(1)}}@keyframes feedback-draw{from{stroke-dashoffset:42}to{stroke-dashoffset:0}}@keyframes feedback-rays{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:scale(1)}}
@media(max-width:600px){html body .feedback-toast{right:16px;bottom:16px;padding:16px 13px;gap:10px}.feedback-toast .feedback-icon{width:46px;height:46px}.feedback-toast-copy strong{font-size:14px}}
@media print{html body .feedback-toast{display:none!important}}
@media(prefers-reduced-motion:reduce){.feedback-toast,.feedback-symbol,.feedback-check,.feedback-ray{animation:none!important}}
html body .error,html body .error *,html body .registered-phone-error{color:#b63730!important}
`;
export function FeedbackIcon({type='success'}){
 return <svg className="feedback-icon" viewBox="0 0 80 80" aria-hidden="true" focusable="false">{type==='error'?<><circle cx="40" cy="40" r="29" fill="#f7ddda"/><g className="feedback-ray" fill="#c33e35">{[[18,9,2],[41,4,2.5],[63,12,2],[74,31,2],[72,55,2.5],[59,71,2],[34,76,2],[12,63,2.5],[5,40,2]].map(([cx,cy,r],i)=><circle key={i} cx={cx} cy={cy} r={r}/>)}</g><g className="feedback-symbol"><circle cx="40" cy="40" r="20" fill="#c33e35"/><path d="m33 33 14 14m0-14L33 47" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"/></g></>:<><g className="feedback-ray" stroke="#58bf87" strokeWidth="3.5">{[0,45,90,135,180,225,270,315].map(angle=><path key={angle} d="M40 3v6" transform={`rotate(${angle} 40 40)`}/>)}</g><g className="feedback-symbol"><path d="m40 13 9-2 7 7 9 3 2 10 5 9-5 9-2 10-9 3-7 7-9-2-9 2-7-7-9-3-2-10-5-9 5-9 2-10 9-3 7-7z" fill="#58bf87" stroke="#58bf87" strokeWidth="3" strokeLinejoin="round"/><path className="feedback-check" d="m27 40 9 9 18-19" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></g></>}</svg>;
}
export function FeedbackMessage({type='error',children}){
 return <><style>{styles}</style><div className={`feedback-message feedback-${type}`} role={type==='error'?'alert':'status'}><FeedbackIcon type={type}/><span>{children}</span></div></>;
}
export function FeedbackToast({message,type='success',onClose}){
 return createPortal(<><style>{styles}</style><div className={`feedback-toast feedback-${type}`} role={type==='error'?'alert':'status'} aria-atomic="true"><FeedbackIcon type={type}/><div className="feedback-toast-copy"><strong>{type==='error'?'Action unsuccessful':'Success'}</strong><p>{message}</p></div><button type="button" className="feedback-dismiss" aria-label="Dismiss notification" onClick={onClose}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></>,document.body);
}
