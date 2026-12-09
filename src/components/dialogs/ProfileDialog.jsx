import {FeedbackMessage} from '../common/Feedback';
import PhoneField from '../common/PhoneField';
import {UserIdForm} from '../auth/AccountControls';
import PasswordForm from '../auth/PasswordForm';
import {useWorkspace} from '../../context/WorkspaceContext';
import {Icon,Modal,Field} from '../ui';
const styles=`.profile-current-details{margin:22px 0;border:1px solid #e4ddc8;border-radius:8px;padding:0 16px}.profile-current-details>div{display:grid;grid-template-columns:145px minmax(0,1fr);gap:14px;padding:14px 0;border-bottom:1px solid #ece5d3;font-size:14px;line-height:1.7}.profile-current-details>div:last-child{border:0}.profile-current-details dt{font-size:12px;color:#9c9563}.profile-current-details dd{margin:0;overflow-wrap:anywhere;font-weight:400}.profile-managed-note{font-size:13px;line-height:1.8;margin:18px 0}@media(max-width:500px){.profile-current-details>div{grid-template-columns:minmax(0,1fr);gap:4px}}`;
export default function ProfileDialog(){
 const {user,data,perform,setModal,setUser,setData,setStore,busy,error,notify}=useWorkspace();
 const admin=user.role==='Owner',storeName=user.store==='all'?'All stores':data.stores.find(s=>s.id===user.store)?.name||user.store;
 const phone=user.phone?(user.phone.startsWith('+')?user.phone:'+'+user.phone):'Not configured';
 return <Modal title={user.name} onClose={()=>setModal(null)}><style>{styles}</style><p>{user.role} · {storeName}</p>
 {admin?<><h4 style={{margin:'24px 0 14px'}}>Change user ID</h4><UserIdForm user={user} onChanged={setUser}/><h4 style={{margin:'24px 0 14px'}}>WhatsApp recovery number</h4><p className="modal-intro">{phone}</p><form onSubmit={e=>{e.preventDefault();perform('profile/phone',Object.fromEntries(new FormData(e.currentTarget)),updated=>{setUser(updated);notify('Recovery number saved')})}}><PhoneField label="Registered WhatsApp number" defaultValue={user.phone||''} required/><Field label="Current password to confirm" type="password" name="currentPassword" autoComplete="current-password" required/><button className="secondary full" disabled={busy}>Save recovery number</button></form><h4 style={{margin:'26px 0 14px'}}>Change password</h4><PasswordForm onChanged={setUser}/></>:<><dl className="profile-current-details"><div><dt>User ID</dt><dd>{user.username||user.id}</dd></div><div><dt>Name</dt><dd>{user.name}</dd></div><div><dt>Role</dt><dd>{user.role}</dd></div><div><dt>Store</dt><dd>{storeName}</dd></div><div><dt>WhatsApp recovery number</dt><dd>{phone}</dd></div><div><dt>Password</dt><dd>Managed by admin</dd></div></dl><p className="profile-managed-note">These are your current account details. Contact your admin to change your user ID, recovery number or password.</p></>}
 {error&&<FeedbackMessage>{error}</FeedbackMessage>}<button style={{marginTop:24}} className="secondary full" onClick={()=>perform('logout',{},()=>{setUser(null);setData(null);setModal(null);setStore('all')})}><Icon name="logout" size={18}/>Sign out / switch team member</button></Modal>;
}
