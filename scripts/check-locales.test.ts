import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkLocales } from './check-locales.ts';

function localeDir(files: Record<string, unknown>): string {
  const root = mkdtempSync(join(tmpdir(), 'locales-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), JSON.stringify(content));
  }
  return root;
}

test('same keys, filled in: no problems', () => {
  const root = localeDir({
    'th/a.json': { x: 'ก', n: { y: 'สวัสดี {name}' } },
    'en/a.json': { x: 'A', n: { y: 'Hi {name}' } },
  });
  assert.deepEqual(checkLocales(root), []);
});

test('missing keys are reported on either side', () => {
  const root = localeDir({
    'th/a.json': { x: 'ก', n: { y: 'ข' } },
    'en/a.json': { x: 'A', n: { z: 'B' } },
  });
  assert.deepEqual(checkLocales(root), ['en/a.json: missing "n.y"', 'th/a.json: missing "n.z"']);
});

test('empty texts and different placeholders are reported', () => {
  const root = localeDir({
    'th/a.json': { x: ' ', y: '{{count}} ร้าน' },
    'en/a.json': { x: 'A', y: '{{total}} shops' },
  });
  assert.deepEqual(checkLocales(root), [
    'th/a.json: empty "x"',
    'a.json: "y" uses {count} in th but {total} in en',
  ]);
});

test('a namespace that exists in one language only is reported', () => {
  const root = localeDir({ 'th/a.json': { x: 'ก' }, 'th/b.json': { x: 'ก' }, 'en/a.json': { x: 'A' } });
  assert.deepEqual(checkLocales(root), ['en/b.json: file is missing']);
});
