FROM node:20-alpine AS base

WORKDIR /app

# Copy root manifests
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/services/audit/package.json ./apps/api/services/audit/

# Install dependencies
RUN npm ci --workspace=@vyapaar/shared --workspace=@vyapaar/audit

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/api/services/audit ./apps/api/services/audit

WORKDIR /app/apps/api/services/audit

EXPOSE 4012

ENV NODE_ENV=production
ENV AUDIT_SERVICE_PORT=4012

CMD ["node", "src/server.js"]
