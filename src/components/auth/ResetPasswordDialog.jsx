import {FeedbackMessage} from '../common/Feedback';
import PhoneField from '../common/PhoneField';
import { useState } from 'react';
import { Field, Modal } from '../ui';
import { api } from '../../lib/api';
export default function ResetPasswordDialog({selected,onClose}){
 const [id,setId]=useState(selected),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 return <Modal title="Reset your password" onClose={onClose}><p className="modal-intro">Employee passwords are reset by the admin. For admin account recovery, a temporary password is sent only when this user ID and WhatsApp number match the registered account. It expires in 15 minutes. You must change it after signing in.</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');setMessage('');try{const result=await api('password/reset',{...Object.fromEntries(new FormData(e.currentTarget)),username:id});setMessage(result.message)}catch(err){setError(err.message)}finally{setBusy(false)}}}><Field label="User ID" value={id} onChange={e=>setId(e.target.value)} required/><PhoneField label="Registered WhatsApp number" required/>{error&&<FeedbackMessage>{error}</FeedbackMessage>}{message&&<FeedbackMessage type="success">{message}</FeedbackMessage>}<button className="primary full" disabled={busy}>{busy?'Sending…':'Send temporary password on WhatsApp'}</button></form></Modal>
}
