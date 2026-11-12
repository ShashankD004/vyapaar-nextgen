# Vyapaar NextGEN — Customers Microservice Dockerfile
FROM node:24-alpine

WORKDIR /app

# Copy workspace manifests
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/services/customers/package.json ./apps/api/services/customers/package.json

# Install production workspace dependencies
RUN npm ci --workspace=@vyapaar/shared --workspace=@vyapaar/customers --omit=dev --ignore-scripts

# Copy shared package and Customers Service source
COPY packages/shared ./packages/shared
COPY apps/api/services/customers ./apps/api/services/customers

ENV NODE_ENV=production
ENV CUSTOMERS_SERVICE_PORT=4004

EXPOSE 4004

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.CUSTOMERS_SERVICE_PORT || 4004) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/api/services/customers/src/server.js"]
