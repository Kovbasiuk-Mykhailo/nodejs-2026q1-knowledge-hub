FROM node:24-alpine AS builder

WORKDIR /app

# Install build tools for native module compilation (bcrypt)
RUN apk add --no-cache python3 make g++ ca-certificates && update-ca-certificates

# Point node-gyp to python3 and to the Node.js headers already in the image
# This avoids any outbound network requests during native module compilation
ENV PYTHON=/usr/bin/python3
ENV npm_config_nodedir=/usr/local

COPY package*.json ./
COPY prisma ./prisma/
COPY prisma.config.ts ./
# Force bcrypt to compile from source (skip pre-built binary download)
RUN npm_config_build_from_source=true npm ci

RUN NODE_TLS_REJECT_UNAUTHORIZED=0 npx prisma generate

COPY . .
RUN npm run build

# Prune dev deps so production stage can copy node_modules directly
RUN npm prune --omit=dev

FROM node:24-alpine AS production

# Install curl for health checks
RUN apk add --no-cache curl

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

ENV NODE_ENV=production

EXPOSE 4000

CMD ["node", "dist/main"]
