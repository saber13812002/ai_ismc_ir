FROM node:22-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:22-slim AS builder
WORKDIR /app
# مقصد فوروارد /api — در BUILD بسته می‌شود (JS خروجی). پیش‌فرض همان
# مقصد درست داخل شبکهٔ compose است؛ با compose/`--build-arg` قابل تغییر.
ARG API_PROXY_URL=http://nginx:8000/api
ENV API_PROXY_URL=$API_PROXY_URL
# آدرس عمومی سایت برای پیش‌نمایش مدیا (مثلاً https://ai.ismc.ir)
ARG NEXT_PUBLIC_SITE_URL=https://ai.ismc.ir
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/package.json ./
COPY --from=builder /app/next.config.ts ./
# The runtime runs as `node` (not root); Next.js needs to write its cache
# under /app/.next (fetch-cache, prerender-manifest, etc.) at runtime.
# Without this, requests can log:
#   EACCES: permission denied, mkdir '/app/.next/cache/fetch-cache'
RUN chown -R node:node /app
USER node
EXPOSE 3000
CMD ["npm", "start"]
