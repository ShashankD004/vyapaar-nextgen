FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/services/platform-admin/package.json ./apps/api/services/platform-admin/

RUN npm install --workspace=@vyapaar/shared --workspace=@vyapaar/platform-admin --omit=dev

COPY packages/shared ./packages/shared
COPY apps/api/services/platform-admin ./apps/api/services/platform-admin

WORKDIR /app/apps/api/services/platform-admin
EXPOSE 4023
CMD ["node", "src/server.js"]
