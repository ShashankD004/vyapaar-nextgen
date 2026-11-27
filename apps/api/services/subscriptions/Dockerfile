FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/services/subscriptions/package.json ./apps/api/services/subscriptions/

RUN npm install --workspace=@vyapaar/shared --workspace=@vyapaar/subscriptions --omit=dev

COPY packages/shared ./packages/shared
COPY apps/api/services/subscriptions ./apps/api/services/subscriptions

WORKDIR /app/apps/api/services/subscriptions
EXPOSE 4022
CMD ["node", "src/server.js"]
