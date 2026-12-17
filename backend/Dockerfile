# syntax=docker/dockerfile:1
# Multi-stage build: compile with every dependency, ship only production deps.

# ---------- Stage 1: install everything and compile TypeScript ----------
FROM node:24-alpine AS build
WORKDIR /app

# Prisma's CLI needs OpenSSL on Alpine.
RUN apk add --no-cache openssl

# Copy manifests first so this layer is cached until dependencies change.
COPY package*.json ./
RUN npm ci

# Generate the Prisma client (WASM query compiler + pg driver adapter).
COPY prisma ./prisma
COPY prisma7.config.ts ./
RUN npx prisma generate

# Compile src/ -> dist/.
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------- Stage 2: production dependencies only ----------
FROM node:24-alpine AS prod-deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# ---------- Stage 3: runtime ----------
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache openssl dumb-init

# Production packages...
COPY --from=prod-deps /app/node_modules ./node_modules

# ...plus the generated Prisma client, which `npm ci` does not create.
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma/client ./node_modules/@prisma/client

COPY --from=build /app/dist ./dist
COPY package.json ./

# Run as the unprivileged user that ships with the official Node image.
USER node

EXPOSE 5055

# dumb-init forwards signals so the graceful shutdown in src/index.ts works.
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
