// JavaScript a browser downloads before a page works, gzipped, against the budgets in .size-limit.json.
// size-limit itself cannot tell which of Next's hashed chunks belong to a route; the build manifests can.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';

// Next and React alone are about 130 KB gz, so doc 04 §10's 120 KB for the shop page cannot be met; the
// storefront limits hold today's size instead.
const APPS = ['apps/backoffice', 'apps/storefront'];

interface Budget {
  name: string;
  /** Next route as in the build, e.g. "/s/[slug]/page"; without it the app is a Vite build. */
  route?: string;
  limitKb: number;
}

/** Framework files plus the client chunks of every layout and page on the route. */
export function nextRouteFiles(app: string, route: string): string[] {
  const { rootMainFiles } = JSON.parse(readFileSync(join(app, '.next/build-manifest.json'), 'utf8')) as {
    rootMainFiles: string[];
  };
  const manifest = join(app, '.next/server/app', `${route}_client-reference-manifest.js`);
  const context: { __RSC_MANIFEST?: Record<string, { entryJSFiles: Record<string, string[]> }> } = {};
  runInNewContext(readFileSync(manifest, 'utf8'), context);
  const entries = context.__RSC_MANIFEST?.[route]?.entryJSFiles;
  if (!entries) throw new Error(`${manifest}: no entryJSFiles for ${route}; did Next change its format?`);
  return [...new Set([...rootMainFiles, ...Object.values(entries).flat()])].map((f) => `.next/${f}`);
}

/** Scripts index.html names; lazy route chunks are not in it. */
export function viteEntryFiles(app: string, base: string): string[] {
  const html = readFileSync(join(app, 'dist/index.html'), 'utf8');
  return [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((m) => `dist/${m[1]?.slice(base.length)}`);
}

if (import.meta.main) {
  let failed = false;
  for (const app of APPS.filter((a) => existsSync(join(a, '.size-limit.json')))) {
    for (const { name, route, limitKb } of JSON.parse(
      readFileSync(join(app, '.size-limit.json'), 'utf8'),
    ) as Budget[]) {
      const files = route ? nextRouteFiles(app, route) : viteEntryFiles(app, '/admin/');
      const bytes = files.reduce(
        (sum, f) => sum + gzipSync(readFileSync(join(app, f)), { level: 9 }).length,
        0,
      );
      const ok = bytes <= limitKb * 1024;
      failed ||= !ok;
      console.log(`${ok ? 'ok  ' : 'OVER'} ${name}: ${(bytes / 1024).toFixed(1)} KB gz (limit ${limitKb})`);
    }
  }
  if (failed) process.exit(1);
}
