FROM node:24.24.0-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS build
COPY tsconfig.json tsconfig.build.json tsoa.json ./
COPY src ./src
RUN npm run build

# Used by compose.test.yaml: lint, typecheck, unit and integration tests against a disposable MySQL.
FROM deps AS test
COPY . .
RUN npm run generate
CMD ["sh", "-c", "npm run lint && npm run typecheck && npm test && npm run test:integration"]

FROM node:24.24.0-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
# The list is POST-only (parameters travel in the body), so the check posts an empty filter with Node's fetch.
HEALTHCHECK --interval=5s --timeout=3s --start-period=20s --retries=30 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/tickets/search',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then((r)=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist/main.js"]
