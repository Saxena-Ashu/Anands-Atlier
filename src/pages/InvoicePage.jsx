import { useEffect,useState } from 'react';
import InvoiceDocument from '../components/billing/InvoiceDocument';
import { Brand } from '../components/ui';
import { api } from '../lib/api';
export default function InvoicePage({token}){
  const [invoice,setInvoice]=useState(null),[error,setError]=useState('');
  useEffect(()=>{const refresh=()=>api('invoice?token='+encodeURIComponent(token)).then(setInvoice).catch(e=>setError(e.message));refresh();const timer=setInterval(refresh,5000);return()=>clearInterval(timer)},[token]);
  return <div className="invoice-public">{invoice?<InvoiceDocument invoice={invoice} publicView/>:<div className="public-card"><Brand/><p>{error||'Opening your invoice…'}</p></div>}</div>;
}
