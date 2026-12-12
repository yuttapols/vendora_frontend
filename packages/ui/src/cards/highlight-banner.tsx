import { useId, type ReactNode } from 'react';
import { cn } from '../cn';
import { EmptyState } from '../components/empty-state';
import { Progress } from '../components/progress';
import { Skeleton, SkeletonGroup } from '../components/skeleton';
import type { CardState } from './state';

export interface HighlightBannerProps extends CardState {
  /** Small line above the number, e.g. "Target this month". */
  eyebrow: string;
  value: string;
  goalText: string;
  percent: number;
  progressLabel: string;
  leftText: string;
  rightText: string;
  /** e.g. "On track" */
  status?: ReactNode;
  minis?: { label: string; value: string; note?: string }[];
  chartTitle: string;
  bars: { label: string; value: number; valueText: string }[];
  /** A lime button, full width. */
  action?: ReactNode;
}

const shell =
  'relative isolate h-full overflow-hidden rounded-card bg-linear-115 from-banner-from from-45% to-banner-to p-5 text-white md:p-6';
const eyebrowClass = 'text-xs font-semibold tracking-wide text-banner-text uppercase';

/** The one dark card on a page: progress towards the sales target. The last bar (today) is lime. */
export function HighlightBanner({
  eyebrow,
  value,
  goalText,
  percent,
  progressLabel,
  leftText,
  rightText,
  status,
  minis = [],
  chartTitle,
  bars,
  action,
  loading,
  loadingLabel = '',
  empty,
}: HighlightBannerProps) {
  const id = useId();
  if (loading) {
    return (
      <section className={shell}>
        <SkeletonGroup label={loadingLabel} className="gap-4 *:bg-white/10">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-20 w-full" />
        </SkeletonGroup>
      </section>
    );
  }
  if (empty && bars.length === 0) {
    return (
      <section className={cn(shell, '[&_p]:text-white')}>
        <EmptyState {...empty} />
      </section>
    );
  }
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <section aria-labelledby={id} className={shell}>
      <Orbits />
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="flex min-w-0 flex-col">
          <div className="flex min-h-7 items-center justify-between gap-3">
            <h2 id={id} className={eyebrowClass}>
              {eyebrow}
            </h2>
            {status ? (
              <span className="inline-flex items-center gap-1 rounded-pill bg-lime px-2.5 py-1 text-xs font-bold text-on-lime [&_svg]:size-3.5">
                {status}
              </span>
            ) : null}
          </div>
          <p className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-tight break-words tabular-nums">
            {value}
          </p>
          <p className="mt-1 text-sm text-banner-text">{goalText}</p>
          <Progress value={percent} label={progressLabel} tone="lime" className="mt-4 h-2.5" />
          <p className="mt-2 flex justify-between gap-3 text-sm font-semibold tabular-nums">
            <span>{leftText}</span>
            <span className="text-right">{rightText}</span>
          </p>
          {minis.length ? (
            <dl className="mt-5 grid grid-cols-2 gap-3">
              {minis.map((m) => (
                <div key={m.label} className="rounded-control border border-white/15 bg-white/10 px-4 py-3">
                  <dt className="text-xs font-medium text-banner-text">{m.label}</dt>
                  <dd className="mt-0.5 font-display text-lg font-bold tabular-nums">{m.value}</dd>
                  {m.note ? <dd className="text-xs text-banner-text">{m.note}</dd> : null}
                </div>
              ))}
            </dl>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col">
          <h3 className={cn(eyebrowClass, 'flex min-h-7 items-center')}>{chartTitle}</h3>
          <ul className="mt-2 flex min-h-36 flex-1 gap-2 sm:gap-3">
            {bars.map((b, i) => (
              <li key={b.label} className="group flex flex-1 flex-col items-center gap-2">
                <span className="flex w-full flex-1 flex-col items-center justify-end">
                  <span
                    className={cn(
                      'mb-1 text-[0.6875rem] font-semibold whitespace-nowrap tabular-nums transition-opacity',
                      i === bars.length - 1 ? '' : 'opacity-0 group-hover:opacity-100',
                    )}
                  >
                    {b.valueText}
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      'w-full max-w-12 rounded-t-md transition-colors',
                      i === bars.length - 1 ? 'bg-lime' : 'bg-white/30 group-hover:bg-white/45',
                    )}
                    style={{ height: `${(b.value / max) * 78}%` }}
                  />
                </span>
                <span className="text-xs font-medium text-banner-text">{b.label}</span>
              </li>
            ))}
          </ul>
          {action ? <div className="mt-5 grid">{action}</div> : null}
        </div>
      </div>
    </section>
  );
}

/** Faint circles behind the content. */
function Orbits() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 400"
      fill="none"
      stroke="white"
      className="absolute -top-32 -right-20 -z-10 size-112 opacity-10"
    >
      <circle cx="200" cy="200" r="90" strokeWidth="26" />
      <circle cx="200" cy="200" r="150" strokeWidth="14" />
      <circle cx="200" cy="200" r="194" strokeWidth="6" />
    </svg>
  );
}
