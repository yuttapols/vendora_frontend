import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { nextRouteFiles, viteEntryFiles } from './check-size.ts';

function project(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'size-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

test('next: the framework files plus the chunks of every layout and page on the route, once each', () => {
  const root = project({
    '.next/build-manifest.json': JSON.stringify({ rootMainFiles: ['static/chunks/react.js'] }),
    '.next/server/app/s/[slug]/page_client-reference-manifest.js': `(() => {
      const m = { entryJSFiles: {
        'app/s/[slug]/layout': ['static/chunks/intl.js', 'static/chunks/shop.js'],
        'app/s/[slug]/page': ['static/chunks/shop.js'],
      } };
      globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {};
      globalThis.__RSC_MANIFEST['/s/[slug]/page'] = m;
    })()`,
  });
  assert.deepEqual(nextRouteFiles(root, '/s/[slug]/page'), [
    '.next/static/chunks/react.js',
    '.next/static/chunks/intl.js',
    '.next/static/chunks/shop.js',
  ]);
});

test('next: a route that is not in the build is an error, not a size of zero', () => {
  const root = project({ '.next/build-manifest.json': JSON.stringify({ rootMainFiles: [] }) });
  assert.throws(() => nextRouteFiles(root, '/gone/page'));
});

test('vite: the entry script and its module preloads, not the lazy chunks', () => {
  const root = project({
    'dist/index.html': `<script type="module" crossorigin src="/admin/assets/index-a.js"></script>
      <link rel="modulepreload" crossorigin href="/admin/assets/vendor-b.js">
      <script id="vite-plugin-pwa:register-sw" src="/admin/registerSW.js"></script>`,
    'dist/assets/ConsolePage-c.js': '',
  });
  assert.deepEqual(viteEntryFiles(root, '/admin/'), [
    'dist/assets/index-a.js',
    'dist/assets/vendor-b.js',
    'dist/registerSW.js',
  ]);
});
