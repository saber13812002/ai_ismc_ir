FROM node:22-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:22-slim AS builder
WORKDIR /app
ARG NEXT_PUBLIC_SITE_API_URL=http://localhost:8000/api/v1
ARG SITE_API_URL=http://nginx:8000/api/v1
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ENV NEXT_PUBLIC_SITE_API_URL=$NEXT_PUBLIC_SITE_API_URL
ENV SITE_API_URL=$SITE_API_URL
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/package.json ./
COPY --from=builder /app/next.config.ts ./
# The runtime runs as `node` (not root); Next.js needs to write its cache
# under /app/.next (fetch-cache, prerender-manifest, etc.) at runtime.
# Without this, every request logs:
#   EACCES: permission denied, mkdir '/app/.next/cache/fetch-cache'
RUN chown -R node:node /app
USER node
EXPOSE 3001
CMD ["npm", "start"]
