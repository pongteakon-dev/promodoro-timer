FROM node:22-slim

RUN npm install --global pnpm@12.14.0

WORKDIR /app

# Manifests first, so code changes don't reinstall dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/desktop/package.json apps/desktop/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --filter "@mockup/web..."

COPY apps/web apps/web
COPY packages/ui packages/ui

WORKDIR /app/apps/web
EXPOSE 5173
CMD ["node_modules/.bin/vite", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]
