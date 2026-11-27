FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/services/file-storage/package.json ./apps/api/services/file-storage/

RUN npm install --workspace=@vyapaar/shared --workspace=@vyapaar/file-storage --omit=dev

COPY packages/shared ./packages/shared
COPY apps/api/services/file-storage ./apps/api/services/file-storage

WORKDIR /app/apps/api/services/file-storage
EXPOSE 4021
CMD ["node", "src/server.js"]
