FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY apps/api/services/credit-notes/package*.json ./apps/api/services/credit-notes/

RUN npm ci --workspace=@vyapaar/credit-notes --workspace=@vyapaar/shared

COPY packages/shared/ ./packages/shared/
COPY apps/api/services/credit-notes/ ./apps/api/services/credit-notes/

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app ./

EXPOSE 4014

CMD ["node", "apps/api/services/credit-notes/src/server.js"]
