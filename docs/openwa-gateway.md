# OpenWA gateway setup

Open Stores → WhatsApp → Connect WhatsApp. Atelier starts the OpenWA runtime bundled with Billing on 127.0.0.1:2785 and reads the generated key automatically. It stores its own gateway data under data/openwa-gateway. Scan a QR for each store on first connection.

For local provisioning, set OPENWA_RUNTIME_DIR to your external gateway runtime directory containing node.exe and server/dist/main.js. The legacy browser-worker client and its zstd installer are not part of this application. For a separately hosted gateway (including Render deployments), set OPENWA_GATEWAY_URL and OPENWA_GATEWAY_KEY.

Set PUBLIC_APP_URL to a customer-accessible Atelier address for upload links.
