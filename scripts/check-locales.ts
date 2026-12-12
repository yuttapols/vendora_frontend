// Every text must exist, filled in and with the same placeholders, in Thai and English.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const LOCALES = ['th', 'en'] as const;
const ROOTS = ['apps/backoffice/locales', 'apps/storefront/messages'];
type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === 'string') out.set(prefix + key, value);
    else for (const [k, v] of flatten(value, `${prefix}${key}.`)) out.set(k, v);
  }
  return out;
}

/** i18next writes {{name}}, next-intl {name}; both come back as "{name}". */
const placeholders = (text: string) =>
  [...new Set([...text.matchAll(/\{+\s*(\w+)/g)].map((m) => `{${m[1]}}`))].sort().join(', ') || 'nothing';

/** Problems in one locale folder (th/*.json, en/*.json), as readable lines. */
export function checkLocales(root: string): string[] {
  const problems: string[] = [];
  const files = Object.fromEntries(LOCALES.map((l) => [l, readdirSync(join(root, l)).sort()]));
  for (const file of [...new Set(LOCALES.flatMap((l) => files[l] ?? []))]) {
    const absent = LOCALES.filter((l) => !files[l]?.includes(file));
    if (absent.length > 0) {
      problems.push(...absent.map((l) => `${l}/${file}: file is missing`));
      continue;
    }
    const read = (l: string) => flatten(JSON.parse(readFileSync(join(root, l, file), 'utf8')) as Tree);
    const [th, en] = [read('th'), read('en')];
    for (const key of th.keys()) if (!en.has(key)) problems.push(`en/${file}: missing "${key}"`);
    for (const key of en.keys()) if (!th.has(key)) problems.push(`th/${file}: missing "${key}"`);
    for (const [l, texts] of [
      ['th', th],
      ['en', en],
    ] as const) {
      for (const [key, text] of texts) if (!text.trim()) problems.push(`${l}/${file}: empty "${key}"`);
    }
    for (const [key, text] of th) {
      const [a, b] = [placeholders(text), placeholders(en.get(key) ?? text)];
      if (a !== b) problems.push(`${file}: "${key}" uses ${a} in th but ${b} in en`);
    }
  }
  return problems;
}

if (import.meta.main) {
  const problems = ROOTS.flatMap((root) => checkLocales(root).map((p) => `${root}/${p}`));
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('Locales: th and en match');
}
