FROM node:alpine

RUN apk add --no-cache make curl

WORKDIR /app

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .
RUN npm run build

EXPOSE 3000

HEALTHCHECK --interval=17s --timeout=5s --retries=3 \
  CMD curl -sf -X POST -H 'Content-Type: application/json' \
  -d '{"query":"{ ping }"}' http://127.0.0.1:3000/graphql >/dev/null

CMD sh -c 'for i in $(seq 1 30); do npx prisma migrate deploy && exec node dist/main.js; echo "waiting for database..."; sleep 2; done; exit 1'