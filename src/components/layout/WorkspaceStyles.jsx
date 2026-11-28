const layoutStyles = `
:root {
  font-family:Arial,Helvetica,sans-serif;
  color:#30362c;
  background:#faf8f3;
  font-synthesis:none;
  -webkit-font-smoothing:antialiased;
  font-size:16px}
* {
  box-sizing:border-box}
body {
  margin:0}
button,input,select,textarea {
  font:inherit}
button {
  cursor:pointer;
  border:0;
  background:none;
  color:inherit;
  transition:background .2s,transform .2s}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible {
  outline:2px solid #9c9563;
  outline-offset:3px}
button:disabled {
  opacity:.5;
  cursor:not-allowed}
a {
  color:#8b8454;
  text-decoration:none}
p {
  line-height:1.65;
  margin:0;
  color:#898b7f}
h1,h2,h3,h4 {
  margin:0;
  font-weight:500}
h1,h2 {
  font-family:Georgia,'Times New Roman',serif}
svg {
  flex-shrink:0}
small {
  display:block;
  color:#a2a392;
  font-size:11px}
strong {
  font-weight:500}
.app-shell {
  display:flex;
  min-height:100vh}
.sidebar {
  width:232px;
  background:#fffefa;
  border-right:1px solid #e9e8e0;
  display:flex;
  flex-direction:column;
  padding:27px 17px 0;
  position:fixed;
  inset:0 auto 0 0;
  z-index:10;
  height:100dvh;
  overflow-y:auto;
  overscroll-behavior:contain;
  scrollbar-width:thin;
  scrollbar-color:#c4bfa3 transparent}
.sidebar{overflow:hidden;padding-bottom:0}.sidebar>.brand{flex-shrink:0;padding-bottom:22px}.sidebar-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#c4bfa3 transparent;padding-bottom:18px}.sidebar>.sidebar-scroll{flex-shrink:1}.sidebar-scroll::-webkit-scrollbar{width:5px}.sidebar-scroll::-webkit-scrollbar-thumb{background:#c4bfa3;border-radius:5px}
.sidebar > * {flex-shrink:0}
.sidebar nav {flex-shrink:0}
.sidebar::-webkit-scrollbar {width:5px}
.sidebar::-webkit-scrollbar-thumb {background:#c4bfa3;border-radius:5px}
.brand {
  text-align:center;
  color:#9c9563}
.brand .sun {
  width:71px;
  height:41px;
  display:block;
  margin:0 auto 10px;
  fill:none}
.brand>div {
  font-family:Georgia,serif;
  letter-spacing:2.3px;
  font-size:16px;
  white-space:nowrap}
.brand>span {
  display:block;
  font-size:11px;
  letter-spacing:2.1px;
  margin-top:9px}
.workspace-label {
  display:flex;
  align-items:center;
  gap:10px;
  margin:30px 0 26px;
  padding:12px 9px;
  border:1px solid #e8e6da;
  border-radius:7px;
  font-size:14px}
.workspace-label>svg {
  margin-left:auto}
.workspace-label small {
  font-size:11px;
  margin-top:4px}
.workspace-icon {
  display:grid;
  place-items:center;
  width:30px;
  height:32px;
  border-radius:5px;
  background:#eeede3;
  color:#928c5e}
.nav-group {
  margin-bottom:26px}
.nav-group>span {
  display:block;
  font-size:11px;
  letter-spacing:1.8px;
  color:#a3a397;
  padding:0 13px 12px}
.nav-item {
  display:flex;
  align-items:center;
  gap:12px;
  padding:12px 13px;
  border-radius:6px;
  width:100%;
  text-align:left;
  font-size:14px;
  color:#797c70;
  margin-bottom:4px}
.nav-item svg {
  color:#96998b}
.nav-item:hover {
  background:#f5f4ee}
.nav-item.active {
  background:#eeede2;
  color:#6f6b43;
  font-weight:600}
.nav-item.active:before {
  content:'';
  position:absolute;
  left:0;
  width:3px;
  height:26px;
  border-radius:0 4px 4px 0;
  background:#9c9563}
.nav-item b {
  margin-left:auto;
  font-size:11px;
  padding:3px 6px;
  background:#e4e1cc;
  color:#827943;
  border-radius:4px;
  font-weight:500}
.sidebar-bottom {
  margin-top:auto}
.craft-note {
  background:linear-gradient(120deg,#f4f3e9,#f8f7f1);
  border:1px solid #eae7da;
  border-radius:7px;
  padding:17px;
  margin:16px 3px 18px;
  color:#999369}
.craft-note h4 {
  font:16px Georgia,serif;
  margin:9px 0 7px;
  color:#656845}
.craft-note p {
  font-size:12px;
  line-height:1.8}
.craft-note>span {
  border-top:1px solid #e6e3d5;
  display:flex;
  justify-content:space-between;
  font-size:11px;
  letter-spacing:1.5px;
  padding-top:12px;
  margin-top:14px}
.craft-note>span span {
  font-size:16px}
.profile {
  display:flex;
  align-items:center;
  gap:10px;
  width:calc(100% + 34px);
  margin-left:-17px;
  padding:18px 20px;
  border-top:1px solid #eae8df;
  margin-top:13px;
  text-align:left}
.profile strong {
  font-size:14px}
.profile small {
  font-size:11px;
  margin-top:4px}
.profile>svg {
  margin-left:auto}
.avatar {
  width:34px;
  height:34px;
  border-radius:50%;
  background:#ebe9db;
  color:#8c8657;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  flex-shrink:0;
  font-size:12px}
.owner {
  background:#9c9563;
  color:white;
  font:16px Georgia,serif}
.small-avatar {
  width:30px;
  height:30px;
  font-size:16px}
.color-0 {
  background:#ede9e1;
  color:#8c7a61}
.color-1 {
  background:#e8ece2;
  color:#7c8964}
.color-2 {
  background:#eee5e3;
  color:#9c7e76}
.color-3 {
  background:#e8e9ee;
  color:#7a849a}
.main-shell {
  margin-left:232px;
  width:calc(100% - 232px);
  min-width:0}
.topbar {
  height:71px;
  background:#fffefa;
  border-bottom:1px solid #e9e8e0;
  display:flex;
  align-items:center;
  justify-content:space-between;
  padding:0 34px}
.breadcrumb {
  display:flex;
  align-items:center;
  gap:12px;
  color:#9b9c93;
  font-size:12px}
.breadcrumb strong {
  color:#66695e}
.top-actions {
  display:flex;
  align-items:center;
  gap:22px}
.public-link {
  display:flex;
  align-items:center;
  gap:7px;
  font-size:12px;
  color:#777a6d}
.live {
  display:inline-flex;
  gap:6px;
  align-items:center;
  color:#828b70;
  font-size:11px}
.live i,.tiny-live,.live-dot {
  display:inline-block;
  width:5px;
  height:5px;
  background:#8d9a77;
  border-radius:50%;
  flex-shrink:0}
.live i {
  box-shadow:0 0 0 3px #eff2ea}
.offline {
  color:#b18b56}
.icon-button {
  width:30px;
  height:30px;
  display:grid;
  place-items:center;
  color:#858779;
  border-radius:5px}
.icon-button:hover {
  background:#eeede5}
.notification {
  position:relative}
.notification i {
  position:absolute;
  right:5px;
  top:3px;
  width:5px;
  height:5px;
  background:#a69b68;
  border:1px solid white;
  border-radius:50%}
main {
  padding:31px 34px 0;
  max-width:1800px;
  margin:auto}
.page-heading {
  display:flex;
  justify-content:space-between;
  align-items:center;
  margin-bottom:27px;
  gap:20px}
.eyebrow {
  font-size:11px;
  letter-spacing:1.7px;
  color:#959580}
.page-heading h1 {
  font-size:33px;
  letter-spacing:-.7px;
  margin:8px 0}
.heading-dot {
  font-size:25px;
  color:#b1a97a;
  margin-left:13px}
.page-heading p {
  font-size:13px}
.page-actions {
  display:flex;
  gap:10px;
  align-items:center;
  align-self:flex-end;
  margin-bottom:4px}
.page-actions select {
  width:132px;
  font-size:12px;
  height:36px}
.primary {
  background:#9c9563;
  color:white;
  border:1px solid #9c9563;
  box-shadow:0 2px 3px #54513510}
.primary:hover {
  background:#898251}
.secondary {
  border:1px solid #e0dfd3;
  background:#fffefa;
  color:#73765f}
.secondary:hover {
  background:#f0eee4}
.full {
  width:100%;
  margin-top:15px}
.text-button {
  display:inline-flex;
  align-items:center;
  gap:8px;
  font-size:12px;
  color:#8d8758;
  padding:3px 0}
.olive {
  color:#8e895e}
.amber {
  color:#b59a61}
.green {
  color:#7e9578}
.rose {
  color:#b78d7c}
.panel {
  background:#fffefa;
  border:1px solid #e8e6dd;
  border-radius:7px;
  overflow:hidden}
.section-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:15px;
  padding:20px 21px}
.section-heading h2 {
  font:18px Georgia,serif;
  letter-spacing:-.2px;
  display:flex;
  align-items:center;
  gap:8px}
.section-heading p {
  font-size:11px;
  margin-top:6px}
.count {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  background:#f0efe5;
  border:1px solid #e5e3d7;
  color:#8d875d;
  min-width:20px;
  height:18px;
  padding:0 5px;
  border-radius:4px;
  font:9px Arial}
.table-wrap {
  overflow:auto}
table {
  width:100%;
  border-collapse:collapse;
  text-align:left;
  white-space:nowrap}
th {
  background:#faf9f4;
  color:#a4a394;
  font-size:11px;
  font-weight:500;
  letter-spacing:.7px;
  padding:13px 14px;
  border-bottom:1px solid #eeece3}
td {
  padding:15px 14px;
  border-bottom:1px solid #efede5;
  font-size:12px;
  color:#74786b}
td:first-child,th:first-child {
  padding-left:21px}
td:last-child {
  color:#b4b4a8}
tr:last-child td {
  border-bottom:0}
tbody tr:hover {
  background:#faf9f1}
tbody tr[tabindex] {
  cursor:pointer}
td strong {
  font-size:12px;
  color:#555c4c}
td small {
  margin-top:5px;
  font-size:11px}
.customer-cell {
  display:flex;
  gap:9px;
  align-items:center}
.customer-cell .avatar {
  width:30px;
  height:30px;
  font-size:11px}
.store-label {
  font-size:11px;
  color:#949584}
.status {
  display:inline-flex;
  align-items:center;
  gap:5px;
  border-radius:4px;
  font-size:11px;
  padding:5px 7px;
  white-space:nowrap;
  color:#9c9563;
  background:#f3f0e1}
.status i {
  width:4px;
  height:4px;
  background:currentColor;
  border-radius:50%}
.status-0 {
  color:#af9456;
  background:#f8f1df}
.status-1 {
  color:#a4896a;
  background:#f5eee4}
.status-2 {
  color:#89835b;
  background:#eeedde}
.status-3 {
  color:#8c8499;
  background:#f0edf3}
.status-4 {
  color:#7b9673;
  background:#edf3e8}
.status-5 {
  color:#758b86;
  background:#eaf1ee}
.date-cell {
  font-size:11px}
.page-footer {
  display:flex;
  justify-content:space-between;
  gap:12px;
  font-size:11px;
  color:#b2b1a3;
  border-top:1px solid #e9e7df;
  padding:17px 0;
  margin-top:27px;
  letter-spacing:.2px}
.page-footer>span:first-child>span {
  margin:0 8px}
.page-footer>span:last-child {
  display:flex;
  align-items:center;
  gap:6px}

.search-field {
  display:flex;
  align-items:center;
  gap:7px;
  border:1px solid #e7e4d8;
  border-radius:5px;
  padding:0 10px;
  color:#9c9d8e;
  min-width:230px}
.search-field input {
  border:0!important;
  background:none!important;
  width:100%;
  font-size:12px;
  padding:10px 0!important}
.muted {
  color:#9b9d8c}
.empty {
  text-align:center;
  padding:55px 25px;
  color:#a09b79}
.empty h2 {
  font-size:26px;
  margin:20px 0 12px}
.empty p {
  font-size:15px;
  margin-bottom:20px}
.overlay {
  position:fixed;
  inset:0;
  background:#282a2259;
  backdrop-filter:blur(5px);
  z-index:100;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:25px;
  animation:fade .18s}
.modal {
  background:#fffefa;
  width:510px;
  max-width:100%;
  max-height:92vh;
  overflow:auto;
  border:1px solid #e5e2d4;
  border-radius:12px;
  box-shadow:0 20px 100px #1c211b30;
  padding:30px}
.modal.wide {
  width:780px}
.modal>header {
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  border-bottom:1px solid #ebe8dc;
  padding-bottom:21px;
  margin-bottom:20px}
.modal header h2 {
  font-size:28px;
  margin-top:9px}
.modal-intro {
  font-size:15px;
  margin-bottom:24px}
.field {
  display:flex;
  flex-direction:column;
  gap:8px;
  margin:0 0 17px;
  min-width:0}
.field>span {
  color:#80846c;
  font-size:12px}
.field input,.field select,.field textarea,select {
  border:1px solid #dfdfd1;
  border-radius:5px;
  background:#fffefa;
  color:#666c55;
  padding:11px 12px;
  width:100%;
  font-size:15px}
.field input::placeholder,.field textarea::placeholder {
  color:#b1b1a3;
  font-size:14px}
.field textarea {
  resize:vertical}
.form-grid {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:0 20px}
.form-section-title {
  display:flex;
  align-items:center;
  gap:8px;
  font-size:15px;
  color:#7f825e;
  margin:9px 0 18px}
.form-section-title span {
  margin-left:auto;
  font-size:11px;
  color:#aaa98e}
.measure-grid {
  display:grid;
  grid-template-columns:repeat(6,1fr);
  gap:12px}
.modal-footer {
  display:flex;
  justify-content:flex-end;
  gap:10px;
  border-top:1px solid #eae7da;
  margin-top:12px;
  padding-top:20px}
.error {
  color:#b46f5d;
  font-size:15px;
  margin:10px 0}
.success {
  color:#77936b;
  padding:12px;
  background:#f0f5ed;
  border-radius:5px}
.order-modal-top {
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:10px}
.order-modal-top h3 {
  font-size:17px}
.order-modal-top p {
  font-size:12px;
  margin-top:7px}
.detail-blocks {
  display:grid;
  grid-template-columns:repeat(4,1fr);
  gap:12px;
  padding:20px;
  background:#f6f5ed;
  border-radius:7px;
  margin:22px 0}
.detail-blocks span {
  display:block;
  font-size:11px;
  letter-spacing:1px;
  color:#9a9a81}
.detail-blocks strong {
  display:block;
  font-size:21px;
  margin-top:9px}
.detail-text {
  font-size:15px;
  margin:10px 0 20px}
.measurement-display {
  display:flex;
  gap:22px;
  flex-wrap:wrap;
  padding:15px;
  border:1px solid #eae6d8;
  border-radius:5px;
  margin:16px 0}
.measurement-display span {
  display:block;
  font-size:11px;
  color:#9b9c86}
.measurement-display strong {
  display:block;
  font-size:20px;
  margin-top:7px}
.measurement-display small {
  display:inline;
  font-size:11px}
.order-actions {
  display:flex;
  flex-wrap:wrap;
  gap:10px;
  margin:20px 0}
.approval-form {
  background:#f4f3e9;
  padding:20px;
  border:1px solid #e5e2cf;
  border-radius:7px;
  margin-top:25px}
.approval-form h4 {
  font:19px Georgia,serif;
  margin-bottom:18px}
.approval-form .primary {
  width:100%;
  margin-top:7px}
.tracking-code {
  display:flex;
  align-items:center;
  gap:13px;
  padding:15px;
  border:1px dashed #d4cfaf;
  margin-top:25px;
  border-radius:5px;
  color:#96916a;
  font-size:12px}
.tracking-code strong {
  display:block;
  margin-top:5px;
  font:15px monospace;
  letter-spacing:2px}
.tracking-code button {
  margin-left:auto}
.history p {
  display:flex;
  align-items:center;
  gap:9px;
  font-size:14px;
  padding:12px 0;
  border-bottom:1px solid #eeeadd}
.history i {
  width:5px;
  height:5px;
  background:#a8a275;
  border-radius:50%}
.history span {
  margin-left:auto;
  font-size:11px;
  color:#aaa88e}
.notice-row {
  display:flex;
  gap:15px;
  border-bottom:1px solid #eeebdf;
  padding:17px 0;
  color:#9c9563}
.notice-row p {
  font-size:15px}
.notice-row small {
  margin-top:5px;
  font-size:11px}
.settings-row {
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin:22px 0 12px}
.settings-row strong {
  font-size:15px}
.toast {
  display:flex;
  align-items:center;
  gap:10px;
  position:fixed;
  bottom:28px;
  left:50%;
  transform:translateX(-50%);
  background:#4d5540;
  color:#fffefa;
  border:1px solid #7d856b;
  border-radius:7px;
  padding:15px 18px;
  font-size:15px;
  z-index:200;
  box-shadow:0 8px 25px #0002;
  max-width:90vw;
  animation:fade .2s}
.toast button {
  display:flex;
  color:#e0e5d8;
  margin-left:18px}
.references {
  display:flex;
  gap:12px;
  flex-wrap:wrap}
.references img {
  width:110px;
  height:130px;
  object-fit:cover;
  border-radius:6px}
.public-shell {
  min-height:100vh;
  background:radial-gradient(ellipse at 10% 100%,#e4e2cc,transparent 60%),#faf8f3;
  padding:35px}
.public-shell>.brand .sun {
  width:90px;
  height:52px}
.public-card {
  width:510px;
  max-width:100%;
  margin:45px auto;
  background:#fffefa;
  border:1px solid #e6e1d0;
  padding:42px;
  border-radius:10px;
  box-shadow:0 15px 60px #6b68450a}
.public-card h1 {
  font-size:40px;
  line-height:1.15;
  letter-spacing:-1px;
  margin:17px 0}
.public-card>p {
  font-size:15px;
  margin-bottom:30px}
.public-card>a {
  font-size:12px;
  display:inline-block;
  margin-top:25px}
.tracking-result {
  margin-top:28px;
  padding-top:25px;
  border-top:1px solid #e5e1d1}
.tracking-result h2 {
  font-size:28px;
  margin:10px 0 18px}
.tracking-result>p {
  font-size:14px;
  margin:15px 0}
.timeline {
  margin-top:25px}
.timeline>div {
  display:flex;
  gap:14px;
  align-items:center;
  color:#b4b5a5;
  padding:10px 0;
  position:relative;
  font-size:15px}
.timeline i {
  font-style:normal;
  width:25px;
  height:25px;
  border-radius:50%;
  background:#f0efe7;
  display:grid;
  place-items:center;
  font-size:12px}
.timeline .complete {
  color:#7e825b}
.timeline .complete i {
  background:#a29b6a;
  color:white}
.demo-note {
  font-size:12px;
  background:#f1f0e5;
  color:#9e986e;
  border:1px solid #e9e5d2;
  padding:12px;
  border-radius:5px;
  margin-top:22px;
  text-align:center}
.loading {
  display:flex;
  min-height:100vh;
  align-items:center;
  justify-content:center;
  flex-direction:column;
  gap:30px}
.loading p {
  font-size:15px}
@keyframes fade {
  from {
  opacity:0}
to {
  opacity:1}
}

@media(min-width:1500px) {
  .sidebar {
  width:252px;
  padding-inline:22px}
.main-shell {
  margin-left:252px;
  width:calc(100% - 252px)}
main {
  padding:34px 42px 0}
.topbar {
  padding-inline:42px}
.section-heading h2 {
  font-size:20px}
.profile {
  margin-left:-22px;
  width:calc(100% + 44px)}
}

@media(max-width:1200px) {
  .sidebar {
  width:200px;
  padding-inline:12px}
.main-shell {
  margin-left:200px;
  width:calc(100% - 200px)}
.brand>div {
  font-size:14px}
.profile {
  margin-left:-12px;
  width:calc(100% + 24px);
  padding-inline:15px}
main {
  padding:25px 24px 0}
.topbar {
  padding-inline:24px}
.section-heading {
  padding:17px 15px}
.section-heading h2 {
  font-size:16px}
.page-heading h1 {
  font-size:29px}
.page-heading p {
  max-width:350px}
.page-actions .primary {
  font-size:12px;
  padding:11px}
.page-actions select {
  width:110px}
}

@media(max-width:1000px) {
  .sidebar {
  width:180px}
.main-shell {
  margin-left:180px;
  width:calc(100% - 180px)}
.brand>div {
  font-size:15px;
  letter-spacing:1.6px}
.brand>span {
  font-size:11px}
.nav-item {
  font-size:12px;
  padding-inline:9px;
  gap:9px}
.workspace-label {
  padding:10px 7px;
  font-size:12px}
.workspace-label>svg {
  display:none}
.page-heading {
  align-items:flex-start;
  gap:15px}
.page-actions {
  align-self:center;
  flex-direction:column;
  align-items:stretch}
.page-actions select {
  width:100%}
.top-actions {
  gap:15px}
}

@media(max-width:700px) {
  .sidebar {
  height:auto;
  overflow:visible;
  position:static;
  width:100%;
  padding:15px 15px 0;
  border-right:0;
  border-bottom:1px solid #e5e3d8;
  display:block}
.sidebar .brand {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:10px;
  margin-bottom:15px}
.sidebar .brand .sun {
  margin:0;
  width:38px;
  height:25px}
.sidebar .brand>div {
  font-size:16px}
.sidebar .brand>span,.workspace-label,.sidebar-bottom,.nav-group>span {
  display:none}
.sidebar nav {
  display:flex;
  overflow:auto;
  gap:5px}
.nav-group {
  display:flex;
  gap:5px;
  margin:0}
.nav-item {
  white-space:nowrap;
  padding:11px;
  font-size:12px;
  margin:0;
  gap:6px;
  border-radius:5px 5px 0 0}
.nav-item svg {
  width:15px;
  height:15px}
.nav-item.active:before {
  display:none}
.app-shell {
  display:block}
.main-shell {
  margin:0;
  width:100%}
.topbar {
  height:53px;
  padding:0 18px}
.top-actions {
  gap:14px}
.breadcrumb {
  font-size:11px}
.top-actions .public-link {
  font-size:0;
  gap:0}
.top-actions .live {
  font-size:11px}
.small-avatar {
  width:25px;
  height:25px}
.top-actions .notification {
  display:none}
main {
  padding:24px 17px 0}
.eyebrow {
  font-size:11px;
  letter-spacing:1.5px}
.page-heading {
  gap:10px;
  margin-bottom:20px}
.page-heading h1 {
  font-size:27px;
  margin:8px 0}
.page-heading p {
  font-size:11px;
  max-width:220px}
.heading-dot {
  font-size:19px;
  margin-left:6px}
.page-actions .primary {
  font-size:11px;
  padding:8px 9px;
  gap:4px}
.page-actions .primary svg {
  width:13px}
.page-actions select {
  height:29px;
  font-size:11px}
.page-actions {
  gap:6px;
  min-width:112px}
.section-heading {
  padding:17px}
.section-heading h2 {
  font-size:18px}
.section-heading p {
  font-size:11px}
.section-heading>.text-button {
  font-size:11px;
  gap:4px}
.page-footer {
  font-size:11px;
  flex-direction:column;
  gap:12px}
.section-heading:has(.search-field) {
  flex-wrap:wrap}
.search-field {
  width:100%}
.overlay {
  padding:10px}
.modal {
  padding:23px 19px;
  max-height:94vh}
.modal header h2 {
  font-size:25px}
.form-grid {
  gap:0 12px}
.measure-grid {
  grid-template-columns:repeat(3,1fr)}
.detail-blocks {
  grid-template-columns:1fr 1fr;
  gap:20px}
.order-modal-top {
  align-items:flex-start}
.order-modal-top p {
  font-size:11px;
  max-width:200px}
.order-actions .secondary {
  font-size:11px;
  padding:9px}
.tracking-code strong {
  font-size:15px}
.tracking-code {
  font-size:11px}
.public-shell {
  padding:25px 16px}
.public-card {
  padding:28px;
  margin-top:35px}
.public-card h1 {
  font-size:36px}
}

@media print {
  .sidebar,.main-shell,.modal>header .icon-button,.approval-form,.order-actions,.tracking-code,.history,.toast {
  display:none!important}
.overlay {
  position:static;
  display:block;
  background:white;
  padding:0}
.modal {
  border:0;
  box-shadow:none;
  max-height:none;
  width:100%;
  padding:25px}
.modal>header:before {
  content:'ANAND’S ATELIER · FINAL BILL';
  font:20px Georgia;
  color:#9c9563}
.modal>header {
  flex-direction:column;
  gap:20px}
.references {
  display:none}
}

.page-actions select {padding-block:6px;}

@media(min-width:1100px){
.nav-item{font-size:15px}.breadcrumb,.public-link{font-size:14px}.page-heading h1{font-size:35px}.page-heading p{font-size:15px}.page-actions .primary{font-size:15px}.section-heading h2{font-size:20px}.section-heading p{font-size:12px}th{font-size:11px}td,td strong{font-size:14px}td small{font-size:11px}.store-label{font-size:12px}.status{font-size:11px}.hero-copy .eyebrow{font-size:11px}.hero-copy h2{font-size:32px}.hero-copy p{font-size:14px}.hero-copy button{font-size:14px}.metric>div{font-size:15px}.metric footer,.metric footer b{font-size:11px}.right-column .section-heading h2{font-size:18px}.attention-item strong{font-size:14px}.attention-item p,.attention-item button{font-size:11px}.activity-item p{font-size:12px}.activity-item small{font-size:11px}.store-card h3{font-size:15px}.store-card p{font-size:11px}.store-card small{font-size:11px}.craft-note p{font-size:14px}.profile strong{font-size:15px}
}

/* Responsive workspace shell. Scroll regions remain keyboard and touch accessible. */
html,body,#root{max-width:100%;min-width:0}.app-shell,.main-shell,main,.panel{min-width:0}.sidebar{overflow:hidden}.sidebar-brand{position:relative;flex-shrink:0;padding-bottom:20px}.sidebar-scroll{scrollbar-width:none!important;-ms-overflow-style:none}.sidebar-scroll::-webkit-scrollbar,.sidebar::-webkit-scrollbar{display:none!important}.sidebar-collapse{position:absolute;right:-9px;top:0;width:25px;height:25px;background:#f0eddf;border-radius:50%}.sidebar-collapse svg{transform:rotate(180deg)}.sidebar-backdrop{display:none}.navigation-toggle{flex-shrink:0}.topbar{gap:12px}.breadcrumb{min-width:0;white-space:nowrap}.top-actions{margin-left:auto;min-width:0;gap:12px}.main-shell{transition:margin-left .2s,width .2s}.table-wrap{max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}.panel{overflow:hidden}.section-heading{gap:16px;flex-wrap:wrap}.section-heading>div{min-width:0}.section-heading h2,.page-heading h1{overflow-wrap:anywhere}.search-field{max-width:100%;min-width:0}.search-field input{min-width:0;width:100%}.page-actions{flex-wrap:wrap;min-width:0}.page-actions select{min-width:0;max-width:100%}.form-grid{min-width:0}.field{min-width:0}.field input,.field select,.field textarea{min-width:0;max-width:100%}.modal{max-width:calc(100vw - 32px);overflow-x:hidden}.modal>header{gap:16px}.modal>header>div{min-width:0}.modal header h2{overflow-wrap:anywhere}.modal>header .icon-button{flex-shrink:0}.page-footer{gap:12px;flex-wrap:wrap}.panel>.delivery-legend{padding:14px 21px;margin:0}.karigar-controls{padding:0 21px}.karigar-controls input{width:auto;flex:2;min-width:180px}.karigar-controls select{width:auto;flex:1;min-width:150px}.karigar-summary{margin-inline:21px}.karigar-payments>.modal-intro{padding-inline:21px}.attendance-controls .field{flex:1;min-width:160px}.karigar-payment-tabs{flex-wrap:wrap}.order-tabs{max-width:100%;overflow-x:auto;scrollbar-width:none;flex-wrap:nowrap}.order-tabs::-webkit-scrollbar{display:none}.order-tabs button{flex-shrink:0}.dash-date-range form{min-width:0}.dash-date-range input{max-width:100%}.dash-toolbar-controls{min-width:0}.dash-popup-stats{min-width:0}.invoice-sheet{max-width:100%}.invoice-items{table-layout:auto}.invoice-payment-details{min-width:0}
@media(min-width:701px){.sidebar-compact .sidebar{width:80px;padding-inline:12px}.sidebar-compact .sidebar-brand{padding-top:20px;padding-bottom:18px}.sidebar-compact .sidebar-brand .brand>div,.sidebar-compact .sidebar-brand .brand>span,.sidebar-compact .workspace-label,.sidebar-compact .nav-group>span,.sidebar-compact .nav-label,.sidebar-compact .profile>div,.sidebar-compact .profile>svg,.sidebar-compact .sidebar-bottom>.nav-item{display:none}.sidebar-compact .sidebar-brand .sun{width:42px;height:30px;margin:0 auto}.sidebar-compact .sidebar-collapse{right:0;top:-6px}.sidebar-compact .sidebar-collapse svg{transform:none}.sidebar-compact .nav-item{justify-content:center;padding:13px 8px;position:relative}.sidebar-compact .nav-item b{position:absolute;right:0;top:0;font-size:9px}.sidebar-compact .nav-group{margin-top:12px}.sidebar-compact .sidebar-scroll{padding-top:5px}.sidebar-compact .sidebar-bottom{margin-inline:0;padding-inline:0}.sidebar-compact .profile{justify-content:center;padding-inline:0}.sidebar-compact .main-shell{margin-left:80px;width:calc(100% - 80px)}}
@media(min-width:701px) and (max-width:1050px){.topbar{padding-inline:20px}.top-actions .public-link{display:none}.page-heading{align-items:flex-start;gap:20px}.page-actions{justify-content:flex-end}.dash-toolbar{align-items:flex-start}.dash-toolbar-controls{justify-content:flex-start}.dash-date-range{align-items:flex-start}.dash-date-range form{flex-wrap:wrap}.section-heading .search-field{width:100%}.form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:700px){.sidebar{position:fixed;inset:0 auto 0 0;width:min(290px,86vw);height:100dvh;display:flex;flex-direction:column;padding:26px 18px 0;z-index:60;transform:translateX(-102%);transition:transform .2s;background:#fffefa;border-right:1px solid #e2ddcb;overflow:hidden}.sidebar .brand{display:block;margin-bottom:0}.sidebar .brand .sun{width:70px;height:42px;margin:0 auto 12px}.sidebar .brand>div{font-size:17px;white-space:normal}.sidebar .brand>span{display:block;font-size:10px}.sidebar-brand{padding:0 12px 22px}.sidebar-collapse{display:none}.sidebar-scroll{flex:1;min-height:0;overflow-y:auto;padding-bottom:22px}.sidebar .workspace-label{display:flex}.sidebar nav{display:block;overflow:visible}.sidebar .nav-group{display:block;margin:23px 0}.sidebar .nav-group>span{display:block}.sidebar .nav-item{display:flex;padding:12px 13px;margin:3px 0;border-radius:6px;font-size:14px;white-space:normal}.sidebar .nav-item svg{width:19px;height:19px;flex-shrink:0}.sidebar .nav-item.active:before{display:block}.sidebar .sidebar-bottom{display:block;margin:0;padding-top:16px}.sidebar .profile{display:flex}.sidebar-backdrop{position:fixed;inset:0;background:#39372b55;z-index:55;border:0}.mobile-nav-open .sidebar{transform:translateX(0)}.mobile-nav-open .sidebar-backdrop{display:block}.main-shell,.sidebar-compact .main-shell{width:100%;margin-left:0}.topbar{height:64px;position:sticky;top:0;z-index:30;background:#fffefa;padding:0 14px}.breadcrumb{font-size:12px;overflow:hidden;text-overflow:ellipsis;gap:6px}.top-actions{gap:7px}.top-actions .public-link,.top-actions .live{display:none}.top-actions .small-avatar{width:30px;height:30px}.topbar .icon-button{width:30px;height:30px}main{padding:22px 14px}.page-heading{flex-direction:column;align-items:stretch;gap:16px;margin-bottom:22px}.page-heading h1{font-size:32px}.page-heading p{font-size:13px;line-height:1.6}.page-actions{display:flex;gap:10px;width:100%;justify-content:flex-start}.page-actions select{flex:1;width:auto}.page-actions button{font-size:12px;padding:11px 13px}.section-heading{padding:18px 16px}.section-heading h2{font-size:22px;line-height:1.3}.section-heading p{font-size:12px;line-height:1.6}.section-heading .search-field{width:100%;flex-basis:100%}.table-wrap table{min-width:650px}.table-wrap{scrollbar-width:thin}.table-wrap td,.table-wrap th{padding:13px 12px}.panel>.delivery-legend{padding:12px 16px;gap:10px;font-size:11px}.order-tabs{padding-inline:16px;gap:15px}.overlay{padding:12px;align-items:center}.modal,.modal.wide{width:100%;max-width:100%;max-height:calc(100dvh - 24px);padding:22px 18px;scrollbar-width:none}.modal::-webkit-scrollbar{display:none}.modal header h2{font-size:27px;line-height:1.25}.modal>header{margin-bottom:20px;padding-bottom:17px}.modal .form-grid{grid-template-columns:1fr;gap:14px}.modal .field{margin-bottom:12px}.order-modal-top{flex-wrap:wrap}.detail-blocks{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.detail-blocks strong{font-size:19px}.reference-link{flex-wrap:wrap}.reference-link input{flex-basis:100%}.order-actions{flex-wrap:wrap}.order-actions button{max-width:100%;font-size:12px}.reference-section{padding:16px}.measurement-display{grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.page-footer{padding-top:18px;font-size:10px;line-height:1.7}.karigar-controls{padding:0 16px}.karigar-controls input,.karigar-controls select{width:100%;flex-basis:100%;min-width:0}.karigar-summary{margin-inline:16px;grid-template-columns:1fr}.karigar-payment-tabs button{font-size:12px;padding:10px 12px}.attendance-controls{padding:0 16px;gap:12px}.attendance-controls .field{min-width:0;flex-basis:100%}.attendance-select,.attendance-input{max-width:100%}.invoice-public{padding:16px 8px}.invoice-sheet .invoice-items{min-width:0}.invoice-sheet .invoice-items td,.invoice-sheet .invoice-items th{font-size:10px;padding:8px 5px;white-space:normal}.invoice-items td:nth-child(2){width:auto}.invoice-top{gap:12px}.invoice-top .brand>div{font-size:13px}.invoice-number h1{font-size:19px}.dash-date-range form{width:100%;display:grid;grid-template-columns:1fr 1fr}.dash-date-range form button{grid-column:1/-1;justify-content:center}.dash-date-range label{min-width:0}.analytics-heading .analytics-select{width:100%}.dash-toolbar-controls{width:100%}.dash-toolbar-controls select{max-width:100%;width:100%}.dash-period{width:100%;justify-content:space-between}.dash-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.dash-kpi strong{overflow-wrap:anywhere}.dash-kpi small{font-size:10px}.dash-card-header{align-items:flex-start}.dash-order-details small{overflow-wrap:anywhere}.dash-popup-actions>*{flex:1;justify-content:center}.dash-popup-stats>div{min-width:80px}}
@media(prefers-reduced-motion:reduce){.sidebar,.main-shell{transition:none}}

@media(max-width:700px){.dashboard .dash-date-range form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);width:100%;gap:12px}.dashboard .dash-date-range form button{grid-column:1/-1;justify-content:center}.dashboard .dash-date-range input{width:100%;min-width:0;font-size:12px;padding:10px 8px}.dashboard .dash-period{width:100%;display:flex}.dashboard .dash-period button{white-space:nowrap;flex:1;padding:9px}.dashboard .dash-toolbar-controls{width:100%}.dashboard .dash-toolbar-controls select{width:100%;max-width:100%}.top-actions .notification{display:inline-flex!important;align-items:center;justify-content:center}.topbar .breadcrumb{flex:1}.topbar .top-actions{flex-shrink:0}.karigar-payments .karigar-controls{display:flex;gap:12px}.sidebar-brand .brand{max-width:100%}}

.nav-group-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;padding:9px 12px;margin-bottom:7px;text-align:left;background:transparent;border:0;border-radius:5px;font-size:10px;letter-spacing:1.5px}.nav-group-toggle:hover{background:#f3f0e5}.nav-group-toggle span{font-size:10px;letter-spacing:1.5px}.nav-group-toggle svg{transition:transform .18s;flex-shrink:0}.nav-group-toggle[aria-expanded="true"] svg{transform:rotate(90deg)}.nav-group-content[hidden]{display:none!important}.sidebar .nav-group{margin:15px 0}.navigation-toggle{width:34px;height:34px;display:grid;place-items:center;border:1px solid #e2dcc8;border-radius:7px;background:#faf8f3}.navigation-toggle:hover{background:#eee9d9}.sidebar-brand{padding-top:0!important;padding-bottom:22px}.sidebar .nav-group-content{min-width:0}.sidebar .nav-group-toggle{color:#9c9563}
@media(min-width:701px){.sidebar-compact .nav-group-toggle{display:none}.sidebar-compact .sidebar-brand{padding-top:5px!important}.sidebar-compact .sidebar .nav-group{margin:12px 0}}
@media(max-width:700px){.sidebar .nav-group-toggle{display:flex;font-size:11px;margin-bottom:7px;padding:10px 12px}.sidebar .nav-group-toggle span{display:block;font-size:11px}.sidebar .nav-group-content{display:block}.sidebar .nav-group-content[hidden]{display:none!important}.sidebar .nav-group{margin:16px 0}.sidebar-brand{padding-top:0!important}.topbar .navigation-toggle{width:33px;height:33px}}

.brand .brand-logo{display:block;width:260px;max-width:100%;height:auto;margin:0 auto;object-fit:contain}.brand .brand-mark{display:none}.sidebar .brand{display:block}.sidebar .brand .brand-logo{width:200px}.public-shell>.brand .brand-logo{width:290px}.quote-bill .brand .brand-logo,.bill-draft-letterhead .brand .brand-logo{width:190px}.quote-bill .brand,.bill-draft-letterhead .brand{max-width:45%;flex-shrink:0}.loading .brand-logo{width:250px}
@media(min-width:701px){.sidebar-compact .sidebar-brand .brand-logo{display:none}.sidebar-compact .sidebar-brand .brand-mark{display:block;width:46px;max-width:100%;height:auto;margin:0 auto}}
@media(max-width:600px){.public-shell>.brand .brand-logo{width:240px}.quote-bill .brand .brand-logo,.bill-draft-letterhead .brand .brand-logo{width:130px}}

/* Phone layouts: keep forms readable and controls within the viewport. */
@media screen and (max-width:600px){
 .app-shell,.main-shell,main,.panel{min-width:0}
 .app-shell main{padding-inline:14px}
 .page-heading{flex-wrap:wrap;align-items:flex-start}
 .page-heading .page-actions{width:100%;flex-wrap:wrap;justify-content:flex-start}
 .page-heading .page-actions>*{min-height:44px;max-width:100%}
 .section-heading{gap:12px;flex-wrap:wrap}
 .app-shell input:not([type="checkbox"]):not([type="radio"]),.app-shell select,.app-shell textarea,
 .overlay .modal input:not([type="checkbox"]):not([type="radio"]),.overlay .modal select,.overlay .modal textarea{font-size:16px;min-width:0;max-width:100%;min-height:44px}
 .app-shell button.primary,.app-shell button.secondary,.overlay .modal button.primary,.overlay .modal button.secondary{min-height:44px;white-space:normal;justify-content:center}
 .app-shell button:focus-visible,.overlay button:focus-visible{outline:2px solid #81794a;outline-offset:2px}
 .overlay{padding:8px;padding-top:max(8px,env(safe-area-inset-top));padding-bottom:max(8px,env(safe-area-inset-bottom))}
 .overlay .modal{padding:20px 14px;width:100%;max-width:100%;max-height:calc(100dvh - 16px);overscroll-behavior:contain;scroll-padding-block:20px}
 .overlay .modal>header{gap:12px;padding-bottom:15px;margin-bottom:18px}
 .overlay .modal>header>button{min-width:44px;min-height:44px;display:grid;place-items:center;flex-shrink:0}
 .overlay .modal header h2{font-size:26px;overflow-wrap:anywhere}
 .overlay .form-grid{grid-template-columns:minmax(0,1fr);gap:0}
 .overlay .modal-footer{flex-wrap:wrap;gap:10px;padding-bottom:env(safe-area-inset-bottom)}
 .overlay .modal-footer>button{flex:1;min-width:120px}
 .overlay .order-modal-top{flex-wrap:wrap}
 .overlay .order-modal-top p{max-width:none;overflow-wrap:anywhere;line-height:1.6}
 .overlay .order-section-tabs{scrollbar-width:none;scroll-snap-type:x proximity}
 .overlay .order-section-tabs::-webkit-scrollbar{display:none}
 .overlay .order-section-tabs button{flex:0 0 132px;min-height:56px;scroll-snap-align:start;font-size:13px}
 .overlay .order-work-subtabs{overflow-x:auto;min-width:0}
 .overlay .order-work-subtabs button{flex-shrink:0;min-height:44px}
 .overlay .tracking-code{flex-wrap:wrap;overflow-wrap:anywhere}
 .overlay .tracking-code strong{letter-spacing:1px;font-size:14px;overflow-wrap:anywhere}
 .overlay .outfit-assignment-row{grid-template-columns:minmax(0,1fr)}
 .overlay .outfit-assignment-row>*{min-width:0;grid-column:1/-1}
 .overlay .outfit-row-label{font-size:12px}
 .overlay .outfit-assignment-actions .primary{width:100%}
 .overlay .bill-draft-parties{grid-template-columns:minmax(0,1fr);text-align:left}
 .overlay .bill-draft-reference{text-align:left}
 .overlay .bill-draft-discount-controls{grid-template-columns:minmax(0,1fr)!important}
 .overlay .bill-draft-actions{flex-wrap:wrap}
 .overlay .bill-draft-actions>*{width:100%}
 .app-shell .finance-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 .app-shell .finance-filters>*{min-width:0;width:100%;max-width:100%}
 .app-shell .finance-filters>.field:first-child{grid-column:1/-1}
 .app-shell .finance-filters .field{min-width:0}
 .app-shell .finance-tabs{display:flex;overflow-x:auto;max-width:100%}
 .app-shell .finance-tabs button{flex-shrink:0;min-height:44px}
 .app-shell .supplier-ledger-top-actions{flex-wrap:wrap;width:100%}
 .app-shell .supplier-ledger-top-actions button{flex:1;min-width:120px}
 .app-shell .billing-filter-footer,.app-shell .finance-footer{flex-wrap:wrap;gap:10px}
 .app-shell .table-wrap{max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}
 .app-shell .table-wrap button{min-height:40px}
 .app-shell .search-field input{width:100%;min-width:0}
 .overlay .measurement-editor-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media screen and (max-width:380px){
 .app-shell .finance-filters{grid-template-columns:minmax(0,1fr)}
 .overlay .detail-blocks{padding:14px;gap:14px}
 .overlay .customer-payment-summary{grid-template-columns:minmax(0,1fr)}
}
`;
export default function WorkspaceStyles() {
  return <style>{layoutStyles}</style>;
}
