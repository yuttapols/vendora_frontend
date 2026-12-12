import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import pkg from './package.json' with { type: 'json' };

const api = process.env.API_INTERNAL_ORIGIN ?? 'http://localhost:8080';
const isDev = process.env.NODE_ENV === 'development';
const monorepoRoot = fileURLToPath(new URL('../..', import.meta.url));

const config: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  poweredByHeader: false,
  transpilePackages: ['@vendora/api-client', '@vendora/i18n', '@vendora/ui'],
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${api}/api/:path*` },
      { source: '/files/:path*', destination: `${api}/files/:path*` },
      // Caddy serves /admin in production; in dev it is the back office's own server.
      ...(isDev ? [{ source: '/admin/:path*', destination: 'http://localhost:5173/admin/:path*' }] : []),
    ];
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(config);
