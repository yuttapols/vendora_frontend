import { clampChroma, converter, formatHex, type Oklch } from 'culori';
import { contrastRatio } from './contrast';
import { BRAND, PRESETS, type ThemePresetName } from './presets';

export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type ScaleStep = (typeof SCALE_STEPS)[number];

// OKLCH lightness per step; chroma is reduced towards the very light and very dark ends.
const LIGHTNESS: Record<ScaleStep, number> = {
  50: 0.97,
  100: 0.93,
  200: 0.87,
  300: 0.79,
  400: 0.7,
  500: 0.62,
  600: 0.54,
  700: 0.46,
  800: 0.38,
  900: 0.3,
  950: 0.22,
};
const CHROMA_FACTOR: Record<ScaleStep, number> = {
  50: 0.15,
  100: 0.3,
  200: 0.5,
  300: 0.75,
  400: 0.95,
  500: 1,
  600: 1,
  700: 0.95,
  800: 0.85,
  900: 0.7,
  950: 0.55,
};

const WHITE = '#FFFFFF';
const BLACK = '#000000';
const MIN_CONTRAST = 4.5;
const STEP = 0.02;
const HOVER_SHIFT = 0.06;
// The hardest background of each scheme for text on it: --muted in tailwind-preset.css.
const MUTED = '#F1F5F9';
const MUTED_DARK = '#1E293B';
// Cards in the dark: a filled button has to stand out from them (WCAG 1.4.11).
const SURFACE_DARK = '#111A2E';
const MIN_FILL_CONTRAST = 3;
const HEX = /^#[0-9A-Fa-f]{6}$/;

export interface ThemePalette {
  primary: string;
  scale: Record<ScaleStep, string>;
  onPrimary: typeof WHITE | typeof BRAND.navy;
  accent: string;
  ring: string;
  /** The shop colour as text: shifted until it reads on white/grey (light) or on the dark surfaces. */
  primaryText: string;
  primaryTextDark: string;
  /** Button hover, moved away from the label colour so the label stays readable. */
  primaryHover: string;
  /** The filled button on a dark page: a colour as dark as the page (charcoal, black) is lightened. */
  dark: Pick<ThemePalette, 'primary' | 'onPrimary' | 'primaryHover'>;
  /** True when the chosen colour was darkened to keep text on it readable. */
  adjusted: boolean;
}

const toOklch = converter('oklch');
const hex = (c: Oklch) => formatHex(clampChroma(c, 'oklch')).toUpperCase();

function bestText(primary: string) {
  const white = contrastRatio(primary, WHITE);
  const navy = contrastRatio(primary, BRAND.navy);
  return white >= navy ? { text: WHITE, ratio: white } : { text: BRAND.navy, ratio: navy };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Moves the lightness of `color` (down or up) until it has text contrast on `background`. */
function readableOn(color: string, background: string, step: number): string {
  const base = toOklch(color) as Oklch;
  let result = color;
  let l = base.l;
  while (contrastRatio(result, background) < MIN_CONTRAST) {
    l += step;
    if (l <= 0 || l >= 1) return step < 0 ? BLACK : WHITE;
    result = hex({ ...base, l });
  }
  return result;
}

const hoverOf = (color: string, text: string) => {
  const base = toOklch(color) as Oklch;
  return hex({ ...base, l: clamp01(base.l + (text === WHITE ? -HOVER_SHIFT : HOVER_SHIFT)) });
};

function darkFill(primary: string): ThemePalette['dark'] {
  const base = toOklch(primary) as Oklch;
  let fill = primary;
  let { text, ratio } = bestText(fill);
  for (
    let l = base.l + STEP;
    (contrastRatio(fill, SURFACE_DARK) < MIN_FILL_CONTRAST || ratio < MIN_CONTRAST) && l < 1;
    l += STEP
  ) {
    fill = hex({ ...base, l });
    ({ text, ratio } = bestText(fill));
  }
  return { primary: fill, onPrimary: text, primaryHover: hoverOf(fill, text) };
}

/** doc 04 §2.3: scale in OKLCH (same hue), readable text colour, darken in 2% L steps when neither text colour passes. */
export function buildPalette(input: { preset: ThemePresetName; primaryHex?: string | null }): ThemePalette {
  const preset = PRESETS[input.preset];
  const requested =
    input.primaryHex && HEX.test(input.primaryHex) ? input.primaryHex.toUpperCase() : preset.primary;
  const base = toOklch(requested) as Oklch;

  let primary = requested;
  let { text, ratio } = bestText(primary);
  let adjusted = false;
  for (let l = base.l - STEP; ratio < MIN_CONTRAST && l > 0; l -= STEP) {
    primary = hex({ ...base, l });
    ({ text, ratio } = bestText(primary));
    adjusted = true;
  }

  const scale = Object.fromEntries(
    SCALE_STEPS.map((step) => [
      step,
      hex({ mode: 'oklch', l: LIGHTNESS[step], c: (base.c ?? 0) * CHROMA_FACTOR[step], h: base.h }),
    ]),
  ) as Record<ScaleStep, string>;

  return {
    primary,
    scale,
    onPrimary: text,
    accent: preset.accent,
    ring: scale[400],
    primaryText: readableOn(primary, MUTED, -STEP),
    primaryTextDark: readableOn(primary, MUTED_DARK, STEP),
    primaryHover: hoverOf(primary, text),
    dark: darkFill(primary),
    adjusted,
  };
}
