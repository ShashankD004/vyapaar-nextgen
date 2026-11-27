FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY apps/api/services/exports/package*.json ./apps/api/services/exports/

RUN npm ci --workspace=@vyapaar/exports --workspace=@vyapaar/shared

COPY packages/shared/ ./packages/shared/
COPY apps/api/services/exports/ ./apps/api/services/exports/

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app ./

EXPOSE 4015

CMD ["node", "apps/api/services/exports/src/server.js"]
