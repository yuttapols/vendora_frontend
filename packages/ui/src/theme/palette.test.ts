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

describe('css variables', () => {
  it('toCssVars_coversPrimaryScaleOnPrimaryAccentRing', () => {
    const vars = toCssVars(buildPalette({ preset: 'vendora' }));
    expect(vars['--primary']).toBe('#2563EB');
    expect(vars['--on-primary']).toBe('#FFFFFF');
    expect(vars['--accent']).toBe('#14B8A6');
    expect(Object.keys(vars).filter((k) => k.startsWith('--primary-'))).toHaveLength(11);
    expect(vars['--ring']).toBeDefined();
  });

  it('cssVarsToStyle_rendersInlineStyleForSsr', () => {
    expect(cssVarsToStyle({ '--primary': '#2563EB', '--on-primary': '#FFFFFF' })).toBe(
      '--primary:#2563EB;--on-primary:#FFFFFF',
    );
  });
});
