import { converter } from 'culori';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import { buildPalette, SCALE_STEPS } from './palette';
import { PRESETS, type ThemePresetName } from './presets';
import { cssVarsToStyle, toCssVars } from './cssVars';

const oklch = converter('oklch');
const names = Object.keys(PRESETS) as ThemePresetName[];

describe('buildPalette', () => {
  it('presetDefaults_matchDoc04', () => {
    expect(PRESETS).toEqual({
      vendora: { primary: '#2563EB', accent: '#14B8A6' },
      sunset: { primary: '#C2410C', accent: '#F59E0B' },
      ocean: { primary: '#0F766E', accent: '#38BDF8' },
      berry: { primary: '#BE123C', accent: '#F472B6' },
      forest: { primary: '#15803D', accent: '#A3E635' },
      plum: { primary: '#7C3AED', accent: '#F59E0B' },
      charcoal: { primary: '#334155', accent: '#F59E0B' },
    });
  });

  it('allPresets_onPrimaryContrastAtLeast4_5', () => {
    for (const preset of names) {
      const p = buildPalette({ preset });
      expect(contrastRatio(p.primary, p.onPrimary), preset).toBeGreaterThanOrEqual(4.5);
      expect(p.adjusted, preset).toBe(false);
      expect(p.primary).toBe(PRESETS[preset].primary);
    }
  });

  it('customYellow_readableWithNavyText', () => {
    const p = buildPalette({ preset: 'vendora', primaryHex: '#FFFF00' });
    expect(p.onPrimary).toBe('#0B1E3F');
    expect(contrastRatio(p.primary, p.onPrimary)).toBeGreaterThanOrEqual(4.5);
  });

  it('customMidGray_isAdjustedUntilReadable', () => {
    // Neither white nor navy reaches 4.5:1 on #808080, so L is lowered in 0.02 steps.
    expect(contrastRatio('#808080', '#FFFFFF')).toBeLessThan(4.5);
    expect(contrastRatio('#808080', '#0B1E3F')).toBeLessThan(4.5);
    const p = buildPalette({ preset: 'vendora', primaryHex: '#808080' });
    expect(p.adjusted).toBe(true);
    expect(p.primary).not.toBe('#808080');
    expect(contrastRatio(p.primary, p.onPrimary)).toBeGreaterThanOrEqual(4.5);
  });

  it('customDarkBlue_notAdjusted', () => {
    const p = buildPalette({ preset: 'sunset', primaryHex: '#1E3A8A' });
    expect(p).toMatchObject({ primary: '#1E3A8A', onPrimary: '#FFFFFF', adjusted: false, accent: '#F59E0B' });
  });

  it('scale_isMonotonicInLightness', () => {
    const p = buildPalette({ preset: 'vendora' });
    const lightness = SCALE_STEPS.map((step) => oklch(p.scale[step])?.l ?? 0);
    for (let i = 1; i < lightness.length; i++) {
      expect(lightness[i]).toBeLessThan(lightness[i - 1] ?? 1);
    }
  });

  it('invalidHex_fallsBackToPreset', () => {
    for (const bad of ['red', '#12345', '#GGGGGG', '']) {
      expect(buildPalette({ preset: 'ocean', primaryHex: bad }).primary, bad).toBe('#0F766E');
    }
  });
});

describe('shop colour as text and on hover', () => {
  const PALE = ['#FDE047', '#FFFF00', '#A7F3D0', '#FBCFE8', '#FFFFFF', '#F8FAFC', '#7DD3FC'];
  const palettes = [
    ...names.map((preset) => ({ name: preset as string, p: buildPalette({ preset }) })),
    ...[...PALE, '#808080', '#000000', '#0B1E3F', '#FF0000', '#00FF00', '#0000FF'].map((hex) => ({
      name: hex,
      p: buildPalette({ preset: 'vendora', primaryHex: hex }),
    })),
  ];
  // the backgrounds in tailwind-preset.css: surface, background, muted
  const LIGHT = ['#FFFFFF', '#F8FAFC', '#F1F5F9'];
  const DARK = ['#111A2E', '#0B1220', '#1E293B'];

  it('primaryText_isReadableOnEveryBackground', () => {
    for (const { name, p } of palettes) {
      for (const bg of LIGHT) expect(contrastRatio(p.primaryText, bg), name).toBeGreaterThanOrEqual(4.5);
      for (const bg of DARK) expect(contrastRatio(p.primaryTextDark, bg), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('primaryText_isTheShopColourItselfWhenReadable', () => {
    expect(buildPalette({ preset: 'vendora' }).primaryText).toBe('#2563EB');
  });

  it('primaryHover_keepsTheButtonLabelReadable', () => {
    for (const { name, p } of palettes) {
      expect(contrastRatio(p.primaryHover, p.onPrimary), name).toBeGreaterThanOrEqual(4.5);
    }
    expect(buildPalette({ preset: 'vendora' }).primaryHover).not.toBe('#2563EB');
  });

  it('inTheDark_theButtonStandsOutFromTheCard_andItsLabelStaysReadable', () => {
    for (const { name, p } of palettes) {
      expect(contrastRatio(p.dark.primary, '#111A2E'), name).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(p.dark.onPrimary, p.dark.primary), name).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.dark.onPrimary, p.dark.primaryHover), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('inTheDark_aShopColourThatAlreadyStandsOutIsKept', () => {
    expect(buildPalette({ preset: 'sunset' }).dark.primary).toBe('#C2410C');
  });

  it('darkShades_areReadableOnTheLightOnes', () => {
    for (const { name, p } of palettes) {
      expect(contrastRatio(p.scale[700], p.scale[100]), name).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.scale[700], '#FFFFFF'), name).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('css variables', () => {
  it('toCssVars_coversPrimaryScaleOnPrimaryAccentRing', () => {
    const vars = toCssVars(buildPalette({ preset: 'vendora' }));
    expect(vars['--primary']).toBe('#2563EB');
    expect(vars['--on-primary']).toBe('#FFFFFF');
    expect(vars['--accent']).toBe('#14B8A6');
    expect(Object.keys(vars).filter((k) => /^--primary-\d+$/.test(k))).toHaveLength(11);
    expect(vars['--primary-text']).toBe('#2563EB');
    expect(vars['--primary-text-dark']).toBeDefined();
    expect(vars['--primary-hover']).toBeDefined();
    expect(vars['--ring']).toBeDefined();
    expect(vars['--primary-dark']).toBeDefined();
    expect(vars['--on-primary-dark']).toBeDefined();
    expect(vars['--primary-hover-dark']).toBeDefined();
  });

  it('cssVarsToStyle_rendersInlineStyleForSsr', () => {
    expect(cssVarsToStyle({ '--primary': '#2563EB', '--on-primary': '#FFFFFF' })).toBe(
      '--primary:#2563EB;--on-primary:#FFFFFF',
    );
  });
});
