FROM node:20-alpine AS base

WORKDIR /app

# Copy root manifests
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/services/notifications/package.json ./apps/api/services/notifications/

# Install dependencies
RUN npm ci --workspace=@vyapaar/shared --workspace=@vyapaar/notifications

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/api/services/notifications ./apps/api/services/notifications

WORKDIR /app/apps/api/services/notifications

EXPOSE 4013

ENV NODE_ENV=production
ENV NOTIFICATIONS_SERVICE_PORT=4013

CMD ["node", "src/server.js"]
