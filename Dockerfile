FROM node:22-alpine AS builder

WORKDIR /app
COPY admin/package*.json ./admin/
RUN npm --prefix admin ci
COPY admin ./admin
RUN npm --prefix admin run build

FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/admin/dist ./dist
COPY server ./server

EXPOSE 10000

CMD ["node", "server/index.js"]
