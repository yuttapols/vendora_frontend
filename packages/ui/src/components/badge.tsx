import { TrendingDown, TrendingUp } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../cn';
import { TONE_MARK, TONE_SOFT, type Tone } from '../tones';

const base =
  'inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-xs leading-5 font-medium whitespace-nowrap';

export function Badge({ className, tone = 'neutral', ...props }: ComponentProps<'span'> & { tone?: Tone }) {
  return <span className={cn(base, TONE_SOFT[tone], className)} {...props} />;
}

/** A state: coloured dot + text, never colour alone. */
export function StatusPill({ tone = 'neutral', children, ...props }: ComponentProps<typeof Badge>) {
  return (
    <Badge tone={tone} {...props}>
      <span aria-hidden className={cn('size-1.5 shrink-0 rounded-pill', TONE_MARK[tone])} />
      {children}
    </Badge>
  );
}

export interface Trend {
  direction: 'up' | 'down';
  /** Falling can be good (refunds), so the colour is not taken from the direction. */
  good: boolean;
  /** Short text beside the arrow, e.g. "12.8%". */
  text: string;
  /** The same in words for screen readers, e.g. "Up 12.8%". */
  label: string;
}

export function TrendBadge({ direction, good, text, label }: Trend) {
  const Icon = direction === 'up' ? TrendingUp : TrendingDown;
  return (
    <Badge tone={good ? 'success' : 'danger'} className="gap-1 rounded-md px-1.5 font-semibold tabular-nums">
      <Icon aria-hidden className="size-3.5" />
      <span aria-hidden>{text}</span>
      <span className="sr-only">{label}</span>
    </Badge>
  );
}

export function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-grid h-5 min-w-5 place-items-center rounded-pill bg-muted px-1.5 text-[0.6875rem] font-semibold text-body tabular-nums',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
