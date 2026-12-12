# Build context is the repository root:
#   docker build -f apps/storefront/Dockerfile -t vendora-storefront:0.1.0-local .
FROM node:26-alpine AS build
WORKDIR /repo
RUN npm install --global pnpm@10.34.10
# Only the lockfile first, so a code change does not download the packages again.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
RUN pnpm fetch
COPY . .
RUN pnpm install --frozen-lockfile --offline --filter "@vendora/storefront..."
# These end up in the JavaScript or the route table, so they are fixed at build time. Never put a secret here.
ARG NEXT_PUBLIC_BASE_DOMAIN=vendora.app
ENV NEXT_PUBLIC_BASE_DOMAIN=$NEXT_PUBLIC_BASE_DOMAIN \
    NEXT_PUBLIC_API_BASE=/api/v1 \
    API_INTERNAL_ORIGIN=http://api:8080
RUN pnpm --filter "@vendora/storefront..." run build

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build /repo/apps/storefront/.next/standalone ./
COPY --from=build /repo/apps/storefront/.next/static ./apps/storefront/.next/static
COPY --from=build /repo/apps/storefront/public ./apps/storefront/public
USER node
EXPOSE 3000
# Run time: API_INTERNAL_URL (default http://localhost:8080/api/v1), see .env.example
CMD ["node", "apps/storefront/server.js"]
