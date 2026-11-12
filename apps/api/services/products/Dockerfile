# Vyapaar NextGEN — Products Microservice Dockerfile
FROM node:24-alpine

WORKDIR /app

# Copy workspace manifests
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/services/products/package.json ./apps/api/services/products/package.json

# Install production workspace dependencies
RUN npm ci --workspace=@vyapaar/shared --workspace=@vyapaar/products --omit=dev --ignore-scripts

# Copy shared package and Products Service source
COPY packages/shared ./packages/shared
COPY apps/api/services/products ./apps/api/services/products

ENV NODE_ENV=production
ENV PRODUCTS_SERVICE_PORT=4005

EXPOSE 4005

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PRODUCTS_SERVICE_PORT || 4005) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/api/services/products/src/server.js"]
