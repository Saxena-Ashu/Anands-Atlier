# OpenWA gateway setup

Open Stores → WhatsApp → Connect WhatsApp. Atelier starts the OpenWA runtime bundled with Billing on 127.0.0.1:2785 and reads the generated key automatically. It stores its own gateway data under data/openwa-gateway. Scan a QR for each store on first connection.

For local provisioning, set OPENWA_RUNTIME_DIR to your external gateway runtime directory containing node.exe and server/dist/main.js. The legacy browser-worker client and its zstd installer are not part of this application. For a separately hosted gateway (including Render deployments), set OPENWA_GATEWAY_URL and OPENWA_GATEWAY_KEY.

Set PUBLIC_APP_URL to a customer-accessible Atelier address for upload links.

## Render setup

The Atelier backend is an HTTP client of the OpenWA gateway, not the gateway server itself. The local Billing runtime path exists only on the Windows development computer.

Deploy a compatible OpenWA gateway as a separate service, with persistent storage for its SQLite database and WhatsApp sessions. In that gateway, generate an API key. On the Atelier Render service, add:

- `OPENWA_GATEWAY_URL=https://YOUR-GATEWAY-HOST`
- `OPENWA_GATEWAY_KEY=YOUR-GATEWAY-API-KEY`

Use the gateway host, not the Atelier API host, MongoDB address, or Vercel frontend. The client adds `/api` automatically. Save and redeploy the Atelier backend, then open Stores → WhatsApp → Connect and scan the QR code. Until the gateway is configured and reachable, WhatsApp delivery is unavailable. Existing queued messages are retained.
