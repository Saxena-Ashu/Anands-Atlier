import {Icon} from '../ui';
import {invoiceMarkup} from '../../../shared/invoice-display.mjs';
const styles=`
.invoice-sheet{box-sizing:border-box;width:100%;max-width:900px;margin:0 auto;background:#fffdf8;color:#9c9563;padding:24px 20px 36px;font:12px/1.55 Arial,Helvetica,sans-serif;border:1px solid #e2dcc5;box-shadow:0 6px 24px #00000008}
html body .invoice-sheet,html body .invoice-sheet *{color:#9c9563!important}
.invoice-sheet *{box-sizing:border-box;color:inherit;letter-spacing:normal}
.invoice-sheet h1,.invoice-sheet h2,.invoice-sheet h3,.invoice-sheet p{margin:0;font-family:Arial,Helvetica,sans-serif}
.invoice-sheet h3{font-size:11px;font-weight:700;margin:0 0 4px;line-height:1.5}
.invoice-sheet p{font-size:11px;line-height:1.65;overflow-wrap:anywhere}
.invoice-sheet .bill-letterhead{display:flex;justify-content:space-between;align-items:flex-start;gap:30px;padding:0 0 18px;min-height:90px}
.invoice-sheet .bill-logo{padding-top:12px;flex-shrink:0}.invoice-sheet .bill-logo img{width:190px;max-width:100%;height:auto;display:block}.invoice-sheet .bill-logo{width:32%;max-width:190px}
.invoice-sheet .bill-seller{text-align:right;max-width:65%}.invoice-sheet .bill-seller h1{font-size:19px;line-height:1.4;margin-bottom:3px;font-weight:700}.invoice-sheet .bill-seller p{font-size:10px;line-height:1.6}
.invoice-sheet .bill-title{border-block:1px solid #9c9563;text-align:center;padding:4px 0;font-size:14px;font-weight:700;line-height:1.4}
.invoice-sheet .bill-parties{display:grid;grid-template-columns:1fr 1fr;gap:30px;padding:13px 0 10px}.invoice-sheet .bill-details{text-align:right}.invoice-sheet .bill-address{white-space:pre-line}
.invoice-sheet .bill-supply{font-size:10px;padding-bottom:9px}
.invoice-sheet .bill-table-scroll{overflow-x:auto}.invoice-sheet table{width:100%;border-collapse:collapse;white-space:normal;table-layout:auto;margin:0}
.invoice-sheet th,.invoice-sheet td{border:0;background:transparent;padding:5px 4px;text-align:left;font:10px/1.5 Arial,Helvetica,sans-serif;vertical-align:top;overflow-wrap:anywhere}
.invoice-sheet th{font-weight:700}.invoice-sheet .bill-items thead{display:table-header-group}.invoice-sheet .bill-items thead th{border-block:1px solid #b8ae86}.invoice-sheet .bill-items tbody td{border-bottom:1px solid #e2dcc5}
.invoice-sheet .bill-items th:first-child,.invoice-sheet .bill-items td:first-child{width:24px;padding-left:2px}.invoice-sheet .bill-items th:nth-child(2){width:30%}.invoice-sheet .bill-items td:nth-child(2){min-width:120px}
.invoice-sheet small{display:block;font-size:9px;line-height:1.5;margin-top:2px;font-weight:400}.invoice-sheet .bill-num{text-align:right;white-space:nowrap}.invoice-sheet tfoot td,.invoice-sheet tfoot th{font-weight:700;border-block:1px solid #b8ae86}
.invoice-sheet .bill-lower{display:grid;grid-template-columns:1.1fr 1fr;gap:24px;margin-top:12px;align-items:start}.invoice-sheet .bill-tax{margin-bottom:17px}.invoice-sheet .bill-tax th,.invoice-sheet .bill-tax td{font-size:10px;padding:3px 0 3px 7px}.invoice-sheet .bill-tax th:first-child,.invoice-sheet .bill-tax td:first-child{padding-left:0}
.invoice-sheet .bill-notes>h3{margin-top:15px}.invoice-sheet .bill-notes>p{font-size:10px;line-height:1.65}.invoice-sheet .bill-totals>div{display:flex;justify-content:space-between;gap:18px;padding:4px 0;font-size:11px;line-height:1.6}.invoice-sheet .bill-total{border-top:1px solid #b8ae86;margin-top:3px}.invoice-sheet .bill-balance{border-block:1px solid #b8ae86}
.invoice-sheet .bill-payment{display:grid;grid-template-columns:1fr 1fr;gap:24px;border-top:1px solid #ded7be;padding-top:12px;margin-top:18px;break-inside:avoid}.invoice-sheet .bill-payment p{font-size:10px}.invoice-sheet .bill-upi{display:flex;align-items:center;justify-content:space-between;gap:12px}.invoice-sheet .bill-upi img{width:82px;height:82px;object-fit:contain;flex-shrink:0}
.invoice-sheet .bill-signature{margin:24px 0 0 auto;width:42%;text-align:center;break-inside:avoid}.invoice-sheet .bill-signature p{font-size:10px}.invoice-sheet .bill-signature div{height:54px}.invoice-sheet .bill-signature strong{font-size:10px}
.invoice-sheet .bill-title,.invoice-sheet .bill-items thead th{background:#eeeadb}.invoice-sheet .bill-balance{background:#f1eedf;padding:7px 9px}.invoice-sheet{print-color-adjust:exact;-webkit-print-color-adjust:exact}
.invoice-sheet tr{break-inside:avoid}.invoice-sheet .bill-parties,.invoice-sheet .bill-letterhead,.invoice-sheet .bill-title{break-inside:avoid}.invoice-sheet .bill-totals,.invoice-sheet .bill-tax{break-inside:avoid}

.invoice-actions{display:flex;align-items:center;justify-content:space-between;gap:15px;max-width:900px;margin:0 auto 18px}.invoice-actions p{font-size:13px}.invoice-public{min-height:100vh;padding:30px 20px;background:#faf8f3}.invoice-tracking{display:block;max-width:900px;margin:16px auto;text-align:center;font-size:12px}
@media(max-width:600px){.invoice-sheet{padding:18px 12px 28px}.invoice-sheet .bill-letterhead{gap:15px}.invoice-sheet .bill-seller{max-width:75%}.invoice-sheet .bill-seller h1{font-size:16px}.invoice-sheet .bill-lower{grid-template-columns:1fr;gap:18px}.invoice-sheet .bill-totals{grid-row:1}.invoice-sheet .bill-payment{grid-template-columns:1fr}.invoice-sheet .bill-items{min-width:570px}.invoice-sheet .bill-signature{width:55%}.invoice-actions{align-items:flex-start}.invoice-actions .primary{padding:10px;font-size:12px}.invoice-public{padding:18px 10px}}
@page{size:A4;margin:12mm}
@media print{body{background:#fff!important}.invoice-actions,.invoice-tracking{display:none!important}.invoice-sheet,.invoice-sheet *{visibility:visible!important}.invoice-sheet{border:0!important;box-shadow:none!important;width:100%!important;max-width:none!important;padding:0!important;font-size:11px!important}.invoice-sheet .bill-items{min-width:0!important}.invoice-sheet .bill-lower{grid-template-columns:1.1fr 1fr!important;gap:24px!important}.invoice-sheet .bill-totals{grid-row:auto!important}.invoice-sheet .bill-payment{grid-template-columns:1fr 1fr!important}.invoice-sheet .bill-table-scroll{overflow:visible!important}.invoice-public{padding:0!important;background:#fff!important}.modal:has(.invoice-sheet)>header{display:none!important}.modal:has(.invoice-sheet){padding:0!important;max-width:none!important;width:100%!important}.invoice-sheet .bill-signature{width:42%!important}}
`;
export default function InvoiceDocument({invoice,publicView=false}){
 return <><style>{styles}</style><div className="invoice-actions"><div><span className="eyebrow">YOUR FINAL INVOICE</span><p>{invoice.number} · INR</p></div><button className="primary" onClick={()=>window.print()}><Icon name="bill" size={17}/>Print / Save PDF</button></div><article className="invoice-sheet" aria-label={'Invoice '+invoice.number} dangerouslySetInnerHTML={{__html:invoiceMarkup(invoice)}}/>{publicView&&<a className="invoice-tracking" href={'/?track=1&code='+encodeURIComponent(invoice.tracking)}>Check order status →</a>}</>;
}
