FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4320
COPY --from=build /app/package.json ./
COPY --from=build /app/server.mjs ./
COPY --from=build /app/dist ./dist
EXPOSE 4320
HEALTHCHECK --interval=15s --timeout=5s --retries=4 CMD wget -qO- http://127.0.0.1:4320/healthz || exit 1
CMD ["node", "server.mjs"]
