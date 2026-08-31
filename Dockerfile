FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run check

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4600
WORKDIR /app
RUN addgroup -S orbit && adduser -S orbit -G orbit
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build --chown=orbit:orbit /app/dist ./dist
USER orbit
EXPOSE 4600
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 CMD wget -qO- http://127.0.0.1:4600/api/health || exit 1
CMD ["node", "dist/server/server.js"]
