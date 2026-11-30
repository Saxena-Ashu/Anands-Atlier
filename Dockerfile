# Build the pinned gateway separately; no gateway credentials are bundled.
FROM node:22-bookworm-slim AS gateway-builder
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates git python3 make g++ && update-ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/openwa/server
RUN git clone https://github.com/rmyndharis/OpenWA.git . && git checkout b6a8dd7d77845d123b0e7b9195f18d02451556a7
RUN PUPPETEER_SKIP_DOWNLOAD=true npm ci --include=dev && npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    INVOICE_CHROME_PATH=/usr/bin/chromium \
    INVOICE_CHROME_NO_SANDBOX=true \
    HOST=0.0.0.0 \
    OPENWA_EMBEDDED=true \
    OPENWA_RUNTIME_DIR=/opt/openwa
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=gateway-builder /opt/openwa/server/dist /opt/openwa/server/dist
COPY --from=gateway-builder /opt/openwa/server/node_modules /opt/openwa/server/node_modules
COPY --from=gateway-builder /opt/openwa/server/package.json /opt/openwa/server/package.json
COPY --from=gateway-builder /opt/openwa/server/LICENSE /opt/openwa/server/LICENSE
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node server ./server
COPY --chown=node:node shared ./shared
COPY --chown=node:node public ./public
USER node
EXPOSE 10000
CMD ["node", "server/index.mjs"]
