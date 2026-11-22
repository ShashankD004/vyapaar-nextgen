# Vyapaar NextGEN — Payments Microservice Dockerfile
FROM node:24-alpine

WORKDIR /app

# Copy workspace manifests
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/services/payments/package.json ./apps/api/services/payments/package.json

# Install production workspace dependencies
RUN npm ci --workspace=@vyapaar/shared --workspace=@vyapaar/payments --omit=dev --ignore-scripts

# Copy shared package and Payments Service source
COPY packages/shared ./packages/shared
COPY apps/api/services/payments ./apps/api/services/payments

ENV NODE_ENV=production
ENV PAYMENTS_SERVICE_PORT=4007

EXPOSE 4007

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PAYMENTS_SERVICE_PORT || 4007) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/api/services/payments/src/server.js"]
