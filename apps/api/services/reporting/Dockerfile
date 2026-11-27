FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY apps/api/services/reporting/package*.json ./apps/api/services/reporting/

RUN npm ci --workspace=@vyapaar/reporting --workspace=@vyapaar/shared

COPY packages/shared/ ./packages/shared/
COPY apps/api/services/reporting/ ./apps/api/services/reporting/

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app ./

EXPOSE 4017

CMD ["node", "apps/api/services/reporting/src/server.js"]
