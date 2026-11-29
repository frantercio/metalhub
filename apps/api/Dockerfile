# API Dockerfile (NestJS)
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json pnpm-lock.yaml* ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile

# Generate Prisma Client
COPY packages/db/prisma ./packages/db/prisma/
RUN cd packages/db && pnpm db:generate

# Build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client for all packages
RUN corepack enable pnpm && pnpm db:generate

# Build the API
RUN pnpm build --filter=api

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api/dist ./dist

USER nestjs

EXPOSE 4000

ENV PORT=4000

CMD ["node", "dist/main.js"]