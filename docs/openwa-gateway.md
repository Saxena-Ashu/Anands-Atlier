# Store WhatsApp connections

The Render Docker image bundles a pinned OpenWA gateway. `OPENWA_EMBEDDED=true` starts it on internal loopback port 2785 and reads its automatically generated API key. No account-specific gateway key is required. An external gateway URL/key can still override the bundled service.

Configure WhatsApp only under Stores. Each store can scan a different account, or the owner can select **Use an existing store connection** to share one connected account with another store. Removing one store link keeps shared connections active; removing the last link logs the gateway session out.

The bundled gateway stores its SQLite databases, generated key and paired sessions under `/tmp/atelier/openwa-gateway` by default. Render temporary storage is cleared on replacement/redeploy, requiring accounts to be paired again. To retain pairings, mount persistent storage and set `OPENWA_DATA_DIR` to that mounted directory. MongoDB retains business data independently.

The gateway build and paired WhatsApp delivery must be verified on Render; local tests cover configuration, sharing and disconnect behavior without sending messages.
