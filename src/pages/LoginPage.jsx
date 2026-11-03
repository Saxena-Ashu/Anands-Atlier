import { Brand, Field, Icon } from '../components/ui';
const pageStyles = `
.login-shell  {
  
  display:grid;
  
  grid-template-columns:1.1fr 1fr;
  
  min-height:100vh}
.login-art  {
  
  padding:45px 60px;
  
  display:flex;
  
  flex-direction:column;
  
  justify-content:space-between;
  
  background:radial-gradient(ellipse at 80% 100%,#bdbea1,transparent 70%),repeating-linear-gradient(93deg,#fff1 0 1px,transparent 1px 4px),#e8e7d8;
  
  position:relative;
  
  overflow:hidden}
.login-art:before  {
  
  content:'';
  
  width:650px;
  
  height:350px;
  
  position:absolute;
  
  bottom:-210px;
  
  right:-180px;
  
  transform:rotate(-30deg);
  
  border:60px solid #b8b99b40;
  
  border-radius:50%;
  
  box-shadow:0 0 0 50px #a5a98710,0 0 0 100px #a5a98710,0 0 0 150px #a5a98710}
.login-art .brand  {
  
  align-self:flex-start}
.login-art>div:nth-child(2)  {
  
  position:relative;
  
  margin-top:25px}
.login-art h1  {
  
  font-size:48px;
  
  color:#606449;
  
  letter-spacing:-1.5px;
  
  line-height:1.2;
  
  margin:22px 0}
.login-art p  {
  
  font-size:14px;
  
  color:#92947b;
  
  line-height:1.8}
.login-art>span  {
  
  font-size:11px;
  
  letter-spacing:2px;
  
  color:#969778;
  
  position:relative}
.login-panel  {
  
  padding:60px 20%;
  
  display:flex;
  
  flex-direction:column;
  
  justify-content:center}
.login-panel h1  {
  
  font-size:43px;
  
  line-height:1.15;
  
  margin:15px 0;
  
  color:#555c43;
  
  letter-spacing:-1px}
.login-panel>p  {
  
  font-size:15px;
  
  margin:10px 0 32px}
.login-panel .field  {
  
  margin-bottom:22px}
.login-panel .primary  {
  
  margin-top:0}
.login-panel>a  {
  
  display:flex;
  
  align-items:center;
  
  gap:10px;
  
  justify-content:center;
  
  font-size:12px;
  
  margin-top:26px;
  
  color:#979575}
@media (max-width:1200px) {
  .login-panel  {
  
  padding-inline:15%}
.login-art  {
  
  padding-inline:40px}
.login-art h1  {
  
  font-size:40px}
}
@media (max-width:700px) {
  .login-shell  {
  
  grid-template-columns:1fr}
.login-art  {
  
  padding:25px 28px 35px;
  
  min-height:300px}
.login-art .brand  {
  
  display:flex;
  
  align-items:center;
  
  gap:10px}
.login-art .brand .sun  {
  
  width:40px;
  
  height:30px;
  
  margin:0}
.login-art .brand>span  {
  
  display:none}
.login-art .brand>div  {
  
  font-size:17px}
.login-art h1  {
  
  font-size:35px;
  
  margin:16px 0}
.login-art p  {
  
  font-size:14px}
.login-art>span  {
  
  display:none}
.login-art>div:nth-child(2)>.eyebrow  {
  
  font-size:11px}
.login-panel  {
  
  padding:35px 28px 40px}
.login-panel h1  {
  
  font-size:36px}
.login-panel>p  {
  
  margin-bottom:24px}
.login-panel .field  {
  
  margin-bottom:15px}
}
`;
export default function LoginPage({
  team,
  pin,
  setPin,
  loginId,
  setLoginId,
  error,
  busy,
  perform,
  setUser
}) {
  return <><style>{pageStyles}</style><div className="login-shell"><div className="login-art"><Brand /><div><span className="eyebrow">EXCEPTIONAL CRAFT. EFFORTLESS MANAGEMENT.</span><h1>Every detail matters.<br />Every stitch, a story.</h1><p>Your stores, your people, your craft.<br />Beautifully brought together.</p></div><span>EST. WITH PASSION · CRAFTED FOR EXCELLENCE</span></div><div className="login-panel"><span className="eyebrow">WELCOME TO YOUR ATELIER</span><h1>A beautiful day<br />to create.</h1><p>Sign in to your workspace.</p><form onSubmit={e => {
          e.preventDefault();
          perform('login', {
            id: loginId,
            pin
          }, setUser);
        }}><Field label="Team member"><select value={loginId} onChange={e => setLoginId(e.target.value)}>{team.map(e => <option key={e.id} value={e.id}>{e.name} · {e.role}</option>)}</select></Field><Field label="Access PIN" type="password" value={pin} onChange={e => setPin(e.target.value)} required /><button className="primary full" disabled={busy}>Enter workspace <Icon name="arrow" /></button>{error && <p className="error">{error}</p>}</form><a href="?track=1">Are you a customer? Check your order <Icon name="arrow" size={16} /></a></div></div></>;
}
