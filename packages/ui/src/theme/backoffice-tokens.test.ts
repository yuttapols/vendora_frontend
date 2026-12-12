// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';

const css = readFileSync(new URL('../../../config/backoffice.css', import.meta.url), 'utf8');

/** `--name: #hex;` pairs of one rule block. */
function tokensOf(selector: string): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`no ${selector} block`);
  const block = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]]));
}

const light: Record<string, string | undefined> = tokensOf(':root');
const dark: Record<string, string | undefined> = {
  ...light,
  ...tokensOf('.dark'),
  'primary-text': light['primary-text-dark'],
};

const SURFACES = ['background', 'surface', 'subtle', 'muted'];
const PAIRS: [text: string, background: string][] = [
  ...SURFACES.flatMap((s): [string, string][] => [
    ['foreground', s],
    ['body', s],
    ['muted-foreground', s],
    ['primary-text', s],
  ]),
  ['on-primary', 'primary'],
  ['on-primary', 'primary-hover'],
  ['primary-text', 'primary-soft'],
  ...['success', 'warning', 'info', 'danger', 'teal', 'pink'].map((t): [string, string] => [t, `${t}-soft`]),
  ['danger', 'surface'],
  ['on-primary', 'danger-fill'],
  ['on-lime', 'lime'],
  ...['sidebar', 'sidebar-active'].flatMap((s): [string, string][] => [
    ['sidebar-text', s],
    ['sidebar-muted', s],
  ]),
  ['on-primary', 'banner-from'],
  ['on-primary', 'banner-to'],
  ['banner-text', 'banner-to'],
];

describe('back office tokens', () => {
  it.each([
    ['light', light],
    ['dark', dark],
  ])('%s: every text colour reads on the colour behind it (WCAG AA)', (_scheme, tokens) => {
    const failing = PAIRS.map(([text, background]) => {
      const [a, b] = [tokens[text], tokens[background]];
      if (!a || !b) return `${text} on ${background}: token is missing`;
      const ratio = contrastRatio(a, b);
      return ratio < 4.5 ? `${text} on ${background}: ${ratio.toFixed(2)}` : null;
    }).filter(Boolean);
    expect(failing).toEqual([]);
  });
});
