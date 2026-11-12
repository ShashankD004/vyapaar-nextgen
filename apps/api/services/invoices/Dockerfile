# Vyapaar NextGEN — Invoices Microservice Dockerfile
FROM node:24-alpine

WORKDIR /app

# Copy workspace manifests
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/services/invoices/package.json ./apps/api/services/invoices/package.json

# Install production workspace dependencies
RUN npm ci --workspace=@vyapaar/shared --workspace=@vyapaar/invoices --omit=dev --ignore-scripts

# Copy shared package and Invoices Service source
COPY packages/shared ./packages/shared
COPY apps/api/services/invoices ./apps/api/services/invoices

ENV NODE_ENV=production
ENV INVOICE_SERVICE_PORT=4006

EXPOSE 4006

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.INVOICE_SERVICE_PORT || 4006) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/api/services/invoices/src/server.js"]
