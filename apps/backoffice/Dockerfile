# Build context is the repository root:
#   docker build -f apps/backoffice/Dockerfile -t vendora-backoffice:0.1.0-local .
FROM node:26-alpine AS build
WORKDIR /repo
RUN npm install --global pnpm@10.34.10
# Only the lockfile first, so a code change does not download the packages again.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc ./
RUN pnpm fetch
COPY . .
RUN pnpm install --frozen-lockfile --offline --filter "@vendora/backoffice..."
RUN pnpm --filter "@vendora/backoffice..." run build

# Not a server: the `backoffice-assets` service copies /app/dist into the volume Caddy serves (doc 11 §3).
# Same base as above, because that copy needs a shell.
FROM node:26-alpine
COPY --from=build /repo/apps/backoffice/dist /app/dist
CMD ["ls", "/app/dist"]
