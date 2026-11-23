FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/services/collections/package.json ./apps/api/services/collections/

RUN npm ci --workspace=@vyapaar/shared --workspace=@vyapaar/collections --omit=dev

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4009

RUN apk add --no-cache curl

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=builder /app/apps/api/services/collections/node_modules ./apps/api/services/collections/node_modules
COPY packages/shared ./packages/shared
COPY apps/api/services/collections ./apps/api/services/collections

USER node

EXPOSE 4009

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:4009/health || exit 1

CMD ["node", "apps/api/services/collections/src/server.js"]
