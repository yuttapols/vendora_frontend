/** Pastel background + readable text, for badges, icon tiles and avatars. */
export const TONE_SOFT = {
  neutral: 'bg-muted text-body',
  primary: 'bg-primary-soft text-primary-readable',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  teal: 'bg-teal-soft text-teal',
  pink: 'bg-pink-soft text-pink',
} as const;

export type Tone = keyof typeof TONE_SOFT;

/** Solid mark of the same tone, for dots and bars. */
export const TONE_MARK = {
  neutral: 'bg-muted-foreground',
  primary: 'bg-primary',
  success: 'bg-success-mark',
  warning: 'bg-warning-mark',
  danger: 'bg-danger-mark',
  info: 'bg-info-mark',
  teal: 'bg-chart-5',
  pink: 'bg-chart-3',
} as const satisfies Record<Tone, string>;
