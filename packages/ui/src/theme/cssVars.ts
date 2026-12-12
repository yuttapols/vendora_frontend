import { SCALE_STEPS, type ThemePalette } from './palette';

export function toCssVars(p: ThemePalette): Record<string, string> {
  const vars: Record<string, string> = { '--primary': p.primary };
  for (const step of SCALE_STEPS) {
    vars[`--primary-${step}`] = p.scale[step];
  }
  vars['--on-primary'] = p.onPrimary;
  vars['--primary-text'] = p.primaryText;
  vars['--primary-text-dark'] = p.primaryTextDark;
  vars['--primary-hover'] = p.primaryHover;
  vars['--primary-dark'] = p.dark.primary;
  vars['--on-primary-dark'] = p.dark.onPrimary;
  vars['--primary-hover-dark'] = p.dark.primaryHover;
  vars['--accent'] = p.accent;
  vars['--ring'] = p.ring;
  return vars;
}

/** Inline style text for the SSR <html> tag, so the first paint already has the shop colours. */
export function cssVarsToStyle(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
}
