// Server-safe entry: no React, so Server Components can import it without pulling client components.
export { contrastRatio, relativeLuminance } from './contrast';
export { cssVarsToStyle, toCssVars } from './cssVars';
export { buildPalette, SCALE_STEPS, type ScaleStep, type ThemePalette } from './palette';
export { BRAND, isPresetName, PRESETS, type ThemePresetName } from './presets';
