FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    PUPPETEER_SKIP_DOWNLOAD=true \
    INVOICE_CHROME_PATH=/usr/bin/chromium \
    INVOICE_CHROME_NO_SANDBOX=true \
    HOST=0.0.0.0
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node server ./server
COPY --chown=node:node shared ./shared
COPY --chown=node:node public ./public
USER node
EXPOSE 10000
CMD ["node", "server/index.mjs"]
