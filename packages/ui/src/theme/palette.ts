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
const MIN_CONTRAST = 4.5;
const STEP = 0.02;
const HEX = /^#[0-9A-Fa-f]{6}$/;

export interface ThemePalette {
  primary: string;
  scale: Record<ScaleStep, string>;
  onPrimary: typeof WHITE | typeof BRAND.navy;
  accent: string;
  ring: string;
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

  return { primary, scale, onPrimary: text, accent: preset.accent, ring: scale[400], adjusted };
}
