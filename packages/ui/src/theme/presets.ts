// doc 04 §2.2 — every preset reaches 4.5:1 with white text.
export const PRESETS = {
  vendora: { primary: '#2563EB', accent: '#14B8A6' },
  sunset: { primary: '#C2410C', accent: '#F59E0B' },
  ocean: { primary: '#0F766E', accent: '#38BDF8' },
  berry: { primary: '#BE123C', accent: '#F472B6' },
  forest: { primary: '#15803D', accent: '#A3E635' },
  plum: { primary: '#7C3AED', accent: '#F59E0B' },
  charcoal: { primary: '#334155', accent: '#F59E0B' },
} as const satisfies Record<string, { primary: string; accent: string }>;

export type ThemePresetName = keyof typeof PRESETS;

export const BRAND = {
  navy: '#0B1E3F',
  blue: '#2563EB',
  teal: '#14B8A6',
  orange: '#F59E0B',
  gray: '#64748B',
};

export function isPresetName(value: string): value is ThemePresetName {
  return Object.hasOwn(PRESETS, value);
}
