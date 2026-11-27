FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/services/workflow/package.json ./apps/api/services/workflow/

RUN npm install --workspace=@vyapaar/shared --workspace=@vyapaar/workflow --omit=dev

COPY packages/shared ./packages/shared
COPY apps/api/services/workflow ./apps/api/services/workflow

WORKDIR /app/apps/api/services/workflow
EXPOSE 4020
CMD ["node", "src/server.js"]
