# Anand’s Atelier

Tailoring workspace for quotations, saved measurements, per-outfit production, customer tracking, invoices, payments, attendance, store expenses and supplier ledgers.

## Deployment: Vercel frontend + Render backend + MongoDB Atlas

Use Node.js 22. The frontend builds to `dist`. Render runs the Node API from the included Dockerfile; MongoDB stores application records and GridFS stores developer backups. There is no automatic import from `data/atelier.json` and no generated sample business data.

### 1. MongoDB Atlas

Set the complete connection string in Render's **MONGODB_URI** environment variable. Replace `<db_password>` with the actual database-user password, URL-encoding special characters. Never put the real URI in Git or in a `VITE_` variable. Use **MONGODB_DB=anands_atelier**. Allow the Render service's outbound IP addresses in Atlas Network Access and give the database user read/write access to this database.

A fresh database creates exactly one login:

- User ID: **Developer**
- Password: **Dev@123**

The password is stored as a salted hash. `DEVELOPER_PASSWORD` can override the initial password before the first start. Existing or renamed accounts and changed passwords are preserved on restart. Sign in to the Developer console, create the master admin, then use that admin to create stores and staff. No owner, store, employee, order, customer or invoice is otherwise created automatically.

### 2. Render backend

Connect `https://github.com/Saxena-Ashu/Anands-Atlier` and use the included `render.yaml` Blueprint, or create a Docker Web Service using `Dockerfile` at the repository root.

Set these Render environment values:

- **MONGODB_URI**: your complete secret Atlas URI.
- **MONGODB_DB**: `anands_atelier`.
- **STORAGE_DRIVER**: `mongodb`.
- **NODE_ENV**: `production`.
- **PUBLIC_APP_URL**: your exact Vercel production origin, such as `https://your-project.vercel.app`.
- **OPENWA_EMBEDDED**: `true` (already set by the Docker image). Gateway credentials are generated internally. Leave **OPENWA_GATEWAY_URL** and **OPENWA_GATEWAY_KEY** unset unless overriding with an external gateway.

Render supplies `PORT`; the container binds to `0.0.0.0`. Health checks use `/api/health`. Chromium and fonts are installed in the Docker image for bill PDF generation. No persistent Render disk is required for the application database or backups.

Run **one backend instance**. Workspace state and authenticated sessions are held in memory; atomic MongoDB transactions protect persistence, and a revision check rejects writes from a second active backend. Login is required again after a restart. MongoDB failure stops successful writes; the app does not fall back to a temporary local file.

For continuous business use choose an always-on Render plan. The Docker image bundles an internal OpenWA gateway with automatic key generation. Pair accounts in Stores. Retaining pairings across redeploys requires persistent gateway storage; otherwise scan the QR again. See [OpenWA gateway setup](docs/openwa-gateway.md).

### 3. Vercel frontend

Import the same GitHub repository as a **Vite** project. `vercel.json` configures the build and `dist` output.

Update the backend hostname in the first `vercel.json` rewrite if Render assigns a name other than `anands-atlier.onrender.com`:

`/api/:path*` forwards to `https://YOUR-RENDER-SERVICE.onrender.com/api/:path*`.

This keeps API calls, HttpOnly login cookies, images, payment QR codes and Server-Sent Events under the frontend origin. No MongoDB credentials belong in Vercel. After obtaining the Vercel URL, set Render's `PUBLIC_APP_URL` to that origin and redeploy the backend. Customer invoice, reference and tracking links use this public frontend address.

### Verify the deployment

1. Open `https://YOUR-RENDER-SERVICE.onrender.com/api/health`; expect `ok: true` and `database: MongoDB Atlas`.
2. Open the Vercel site and sign in as Developer. Verify the database is empty apart from that login.
3. Create your master admin, store and users manually.
4. Create a quotation and restart Render; verify the record remains in MongoDB.
5. Open Stores and connect WhatsApp before testing delivery to a number you control. The bundled gateway starts automatically.

## Payments, staff ledgers and production

- Each outfit has Shirts / Coats, Pants and Other measurement presets, extra measurement choices and custom fields. Quotation measurements are saved in inches; existing measurements are converted when saved.
- Customer design links can be resent from the order. Resending renews the link for seven days and invalidates the previous link. Customers can select up to five images together, with a combined 4 MB limit.
- Bill generation, subsequent receipts and full settlement queue a PDF through the store's WhatsApp account. Reminders contain payment totals only. A connected store account and a working Chromium installation are required for PDF delivery.
- Live event streams are backed by authenticated reads every three seconds when a hosting proxy buffers or drops the stream. Karigars can view their work and ledger but cannot change work status.
- Delivered, fully paid orders display Closed. Production history continues to record Delivered.
- Customer receipts feed Payment In. Work-fee settlements and employee payments feed Payment Out without separate editable copies. Historical payments without a known method show Unrecorded.
- Owners can settle up to 100 selected work fees together. All balances are validated before any change; retries do not double-pay.
- Ledgers show amounts due, payments and running balances. Owners can record wages, other dues and payments; other users see only their own ledger. Settle order work fees through Karigar order payments.

## Attendance salary and voucher ledgers

Set each employee's monthly salary and effective/joining date in Create member or Edit member. Salary is attendance-based for everyone: monthly rate divided by calendar days in that month, multiplied by paid day units. Present, paid leave, weekly off and holiday count as one; half day as 0.5; absent and unpaid leave as zero. Days before the salary start date are excluded. Complete every eligible attendance day before posting; unmarked days are never assumed paid or absent.

In Ledgers, select an account, choose Calculate salary and select the month. Review the day-by-day calculation and existing payments, then Post salary voucher after the month ends. Posting creates the amount due once for that employee/month. The saved calculation stays unchanged after later attendance or rate changes; subsequent rates must start after already-posted periods. Set salary to zero for work-fee-only karigars.

Record part or full payments against the salary voucher, or on account. On-account payments and advances apply to the earliest salary/other due; karigar order settlements remain linked to their work fee. Every receipt shows its date, method and voucher number, with the paid and pending amount. Statement date filters calculate opening and closing balances; Cr is payable and Dr is an advance. CSV export and Print are available. Payments continue to feed Payment Out automatically. Only the owner can configure salaries and post/pay vouchers; employees can view their own ledger.

## Run locally

```powershell
npm ci
Copy-Item .env.example .env
# Set your complete MONGODB_URI and MONGODB_DB in .env.
npm run build
npm start
```

Open `http://localhost:3001`. For development run `npm run server` and `npm run dev` in separate terminals; Vite forwards `/api` to port 3001.

For isolated offline development only, explicitly set `STORAGE_DRIVER=json` and `DATA_DIR=./data`. JSON mode is rejected when `NODE_ENV=production`. Private runtime records, `.env` files, WhatsApp sessions, backups, build output and dependencies are ignored by Git.

## Validation

```powershell
npm test
npm run lint
npm run build
```

HTTP tests use temporary JSON databases with explicit test fixtures and do not connect to your Atlas cluster or send real WhatsApp messages. Mongo persistence tests cover record changes, transactions, ordering and competing-server protection with an isolated storage double. A real Atlas deployment still needs its connection/permissions verified using the deployment steps above.

## Source layout

- `src/pages/`: workspace modules and public customer pages.
- `src/components/auth/`: account access and password forms.
- `src/components/billing/`: invoice documents, final bills and customer receipts.
- `src/components/common/`: shared feedback, phone and select controls; `ui.jsx` contains base UI primitives.
- `src/components/customers/`, `dashboard/`, `developer/`: customer lookup, overview and developer tools.
- `src/components/measurements/`, `production/`: outfit measurements, assignments and customer journeys.
- `src/components/dialogs/`, `layout/`: workspace dialogs and shared layout styles.
- `src/context/`, `src/lib/`: workspace state, API client and reusable frontend helpers.
- `shared/`: common quotation, billing, measurement and production rules.
- `server/`: HTTP API, access controls, MongoDB persistence, PDFs and WhatsApp integration.
- `tests/`: validation and isolated workflow tests.
- `public/brand/`: the supplied Anand’s Atelier logo.

## WhatsApp integration

The application uses `server/whatsapp/gateway.mjs` with the bundled internal gateway by default. External gateway settings remain optional overrides. Optional local provisioning lives in `server/whatsapp/provision.mjs`. The old direct browser worker, its smoke checks and its package dependency have been removed. Invoice PDFs still use `puppeteer-core` with installed Chromium.

## Generated and private folders

`node_modules/` contains installed dependencies; `dist/` is the generated frontend build. `.env` and `.local/` hold machine-specific configuration. `data/` contains private local runtime records and WhatsApp state. These folders are ignored by Git; runtime and generated folders are also excluded from linting. Keep business records and paired WhatsApp sessions when cleaning a checkout. Temporary work belongs in ignored `tmp/` or `.tmp*` paths, not in source folders.

## Employee account management

The navigation module is named Ledgers. Employee profiles display current user ID, name, role, store and recovery number as read-only details. Owners manage employee user IDs and recovery numbers in Team & access and initiate password resets. Employee self-service user-ID, recovery-number and routine password changes are blocked by the API, including self-service password-reset requests. A user issued a temporary password must still choose a new password during the required sign-in step. Owner and Developer self-management remain available.

## Cashbook and staff advances

Payment In includes quotation advances and subsequent customer receipts. Payment Out includes store expenses, supplier payments (including payments retained on archived supplier bills), employee payments, karigar work settlements and staff advances. The expenses API and workspace data use the same derived cashbook; linked receipts must not be entered again as manual expenses.

Owners can use Ledgers → select employee or karigar → Give advance, or select the person when adding Payment Out. The payment is saved once and shown in both the person’s ledger and Payment Out, with date, amount, payment method and narration. Advances reduce the net ledger balance. Salary advances allocate to salary / other due vouchers; karigar order settlements remain separate.

Karigars are paid per work / order fee, not monthly salary. Their ledger includes agreed work fees, actual payments, advances and the net payable or advance balance. Salary setup, salary calculation and salary posting are available only for other employee roles. Existing historical vouchers are retained.
