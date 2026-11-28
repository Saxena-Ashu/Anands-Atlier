import {FeedbackMessage} from '../components/common/Feedback';
import {useState} from 'react';
import ResetPasswordDialog from '../components/auth/ResetPasswordDialog';
import { Brand, Field, Icon } from '../components/ui';
const pageStyles = `
.login-shell{display:grid;grid-template-columns:1.1fr 1fr;min-height:100vh;background:#faf8f3}
.login-art{display:flex;align-items:center;justify-content:center;padding:60px 35px;background:#faf8f3}
.login-art .brand{width:100%;text-align:center;color:#9c9563}
.login-art .brand .sun{width:180px;height:110px;margin:0 auto 28px}
.login-art .brand>div{font:clamp(30px,3.3vw,64px) Georgia,serif;letter-spacing:4px;white-space:normal}
.login-art .brand>span{display:block;font-size:clamp(14px,1.3vw,23px);letter-spacing:4px;margin-top:22px}
.login-panel{padding:60px 15%;display:flex;flex-direction:column;justify-content:center;background:#faf8f3}
.login-panel>p{font-size:20px;margin:0 0 32px}.login-panel .field{margin-bottom:22px}
.login-panel>a{display:flex;align-items:center;gap:10px;justify-content:center;font-size:14px;margin-top:26px}
@media(max-width:700px){.login-shell{grid-template-columns:1fr}.login-art{padding:38px 24px 20px}.login-art .brand .sun{width:110px;height:70px;margin-bottom:18px}.login-art .brand>div{font-size:29px}.login-art .brand>span{font-size:12px;letter-spacing:2px}.login-panel{padding:28px 25px 45px}}
`;
export default function LoginPage({
  pin,
  setPin,
  loginId,
  setLoginId,
  error,
  busy,
  perform,
  setUser
}) {
  const [reset,setReset]=useState(false);
  return <><style>{pageStyles}</style><div className="login-shell"><div className="login-art"><Brand /></div><div className="login-panel"><p>Sign in to your workspace.</p><form onSubmit={e => {
          e.preventDefault();
          perform('login', {
            username: loginId,
            password:pin
          }, setUser);
        }}><Field label="User ID" autoComplete="username" value={loginId} onChange={e=>setLoginId(e.target.value)} required/><Field label="Password" type="password" value={pin} onChange={e => setPin(e.target.value)} required /><button className="primary full" disabled={busy}>Enter workspace <Icon name="arrow" /></button>{error && <FeedbackMessage>{error}</FeedbackMessage>}</form><button className="text-button" style={{marginTop:20}} onClick={()=>setReset(true)}>Forgot password? Reset through WhatsApp</button><a href="?track=1">Are you a customer? Check your order <Icon name="arrow" size={16} /></a></div></div>{reset&&<ResetPasswordDialog selected={loginId} onClose={()=>setReset(false)}/>}</>;
}
