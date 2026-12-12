import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

export default defineConfig({
  base: '/admin/',
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      manifest: false, // public/manifest.webmanifest is the source of truth
      workbox: {
        // App shell only (doc 04 §5): no API responses are cached.
        globPatterns: ['**/*.{js,css,html,svg,woff2,webmanifest}'],
        navigateFallback: '/admin/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [],
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
    // Same-origin API in dev; keep Origin = http://localhost:5173 so backend CORS/CSRF checks see the real origin.
    // API_PROXY_TARGET (dev only, never sent to the browser) lets a second backend run on another port.
    proxy: {
      '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:8080', changeOrigin: false },
      // One address in dev, as behind Caddy: everything outside /admin is the storefront, landing page first.
      '^/(?!admin(/|$)|api/)': { target: 'http://localhost:3000', changeOrigin: false, ws: true },
    },
  },
  preview: { port: 4173 },
});
