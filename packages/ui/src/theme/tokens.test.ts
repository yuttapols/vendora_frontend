// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';

const read = (file: string) => readFileSync(new URL(`../../../config/${file}`, import.meta.url), 'utf8');
const backoffice = read('backoffice.css');

/** `--name: #hex;` pairs of one rule block. */
function tokensOf(selector: string, css = backoffice): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`no ${selector} block`);
  const block = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]]));
}

const light: Record<string, string | undefined> = { ...tokensOf(':root'), white: '#ffffff' };
const dark: Record<string, string | undefined> = {
  ...light,
  ...tokensOf('.dark'),
  'primary-text': light['primary-text-dark'],
};

// Landing, sign up and log in lie over the light tokens of either app (brand.css).
const brandLight: Record<string, string | undefined> = {
  ...light,
  ...tokensOf(':root:is(.brand, :has(.brand))', read('brand.css')),
};
const brandDark: Record<string, string | undefined> = {
  ...brandLight,
  ...tokensOf(':root.dark:is(.brand, :has(.brand))', read('brand.css')),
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
  ['white', 'danger-fill'],
  ['on-lime', 'lime'],
  ...['sidebar', 'sidebar-active'].flatMap((s): [string, string][] => [
    ['sidebar-text', s],
    ['sidebar-muted', s],
  ]),
  ['white', 'banner-from'],
  ['white', 'banner-to'],
  ['banner-text', 'banner-to'],
];

describe('back office tokens', () => {
  it.each([
    ['light', light],
    ['dark', dark],
    ['brand light', brandLight],
    ['brand dark', brandDark],
  ])('%s: every text colour reads on the colour behind it (WCAG AA)', (_scheme, tokens) => {
    const failing = PAIRS.map(([text, background]) => {
      const [a, b] = [tokens[text], tokens[background]];
      if (!a || !b) return `${text} on ${background}: token is missing`;
      const ratio = contrastRatio(a, b);
      return ratio < 4.5 ? `${text} on ${background}: ${ratio.toFixed(2)}` : null;
    }).filter(Boolean);
    expect(failing).toEqual([]);
  });

  it.each([
    ['light', brandLight],
    ['dark', brandDark],
  ])('brand %s: the edge of a field can be seen on the card it lies on (WCAG 1.4.11)', (_scheme, tokens) => {
    expect(contrastRatio(tokens.field!, tokens.surface!)).toBeGreaterThanOrEqual(3);
  });
});

// Shop pages: the shop brings its own colour (palette.test.ts), everything else is from the preset.
describe('shop page tokens', () => {
  const preset = read('tailwind-preset.css');
  const shopLight = { ...tokensOf(':root', preset), ...tokensOf('@theme', preset) };
  const shopDark = { ...shopLight, ...tokensOf('.dark', preset) };

  it('dark: text, marks and field edges can be seen', () => {
    const onEverySurface = ['foreground', 'muted-foreground'].flatMap((text) =>
      ['background', 'surface', 'muted'].map((behind) => [text, behind, 4.5] as const),
    );
    const onCards = ['success', 'warning', 'danger', 'info'].map(
      (tone) => [`color-${tone}`, 'surface', 4.5] as const,
    );
    const failing = [...onEverySurface, ...onCards, ['field', 'surface', 3] as const]
      .map(([a, b, min]) => ({ pair: `${a} on ${b}`, min, ratio: contrastRatio(shopDark[a]!, shopDark[b]!) }))
      .filter(({ ratio, min }) => ratio < min);
    expect(failing).toEqual([]);
  });
});
