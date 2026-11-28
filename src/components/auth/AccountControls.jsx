import {FeedbackMessage} from '../common/Feedback';
import PhoneField from '../common/PhoneField';
import {useState} from 'react';
import {Field,Modal} from '../ui';
import {api} from '../../lib/api';
export function UserIdForm({user,onChanged}){
 const [error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 return <form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');setMessage('');try{const updated=await api('account/update',Object.fromEntries(new FormData(e.currentTarget)));onChanged(updated);setMessage('User ID updated.')}catch(err){setError(err.message)}finally{setBusy(false)}}}><Field label="User ID" name="username" defaultValue={user.username||user.id} pattern="[a-zA-Z0-9._\-]{3,50}" required/><Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" required/>{error&&<FeedbackMessage>{error}</FeedbackMessage>}{message&&<FeedbackMessage type="success">{message}</FeedbackMessage>}<button className="secondary full" disabled={busy}>Change user ID</button></form>
}
export function MasterAdminDialog({onClose,onCreated}){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 return <Modal title="Create master admin" onClose={onClose}><p className="modal-intro">This account will have full business administration access. Developer tools stay private.</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await api('master-admins',Object.fromEntries(new FormData(e.currentTarget)));onCreated?.();onClose()}catch(err){setError(err.message)}finally{setBusy(false)}}}><Field label="Full name" name="name" required/><Field label="User ID" name="username" pattern="[a-zA-Z0-9._\-]{3,50}" required/><PhoneField label="Registered WhatsApp number" required/><Field label="Password (at least 8 characters)" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required/>{error&&<FeedbackMessage>{error}</FeedbackMessage>}<button className="primary full" disabled={busy}>Create master admin</button></form></Modal>
}
