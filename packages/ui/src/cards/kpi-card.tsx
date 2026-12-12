import type { ReactNode } from 'react';
import { IconTile } from '../components/avatar';
import { TrendBadge, type Trend } from '../components/badge';
import { Card } from '../components/card';
import { Skeleton } from '../components/skeleton';
import type { Tone } from '../tones';
import { Sparkline } from './sparkline';
import { CardContent, type CardState } from './state';

export interface KpiCardProps extends Omit<CardState, 'empty'> {
  icon: ReactNode;
  tone?: Tone;
  label: string;
  /** Already formatted. Show "—" when there is nothing to count yet. */
  value: string;
  trend?: Trend;
  /** What the trend compares with, e.g. "vs yesterday". */
  note?: string;
  series?: number[];
  seriesKind?: 'line' | 'bar';
  /** Menu button in the corner. */
  action?: ReactNode;
}

export function KpiCard({
  icon,
  tone = 'primary',
  label,
  value,
  trend,
  note,
  series,
  seriesKind = 'line',
  action,
  ...state
}: KpiCardProps) {
  return (
    <Card className="@container">
      <CardContent
        state={state}
        isEmpty={false}
        skeleton={
          <>
            <div className="flex items-center gap-3">
              <Skeleton className="size-10" />
              <Skeleton className="h-4 w-28" />
            </div>
            <div className="mt-auto pt-4">
              <Skeleton className="h-8 w-36" />
              <Skeleton className="mt-3 h-5 w-24" />
            </div>
          </>
        }
      >
        <div className="flex items-center gap-3">
          <IconTile tone={tone}>{icon}</IconTile>
          <h2 className="min-w-0 flex-1 text-sm font-medium text-muted-foreground">{label}</h2>
          {action}
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight font-extrabold tracking-tight break-words text-foreground tabular-nums @3xs:text-[1.75rem]">
              {value}
            </p>
            {trend || note ? (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {trend ? <TrendBadge {...trend} /> : null}
                {note}
              </p>
            ) : null}
          </div>
          {series ? (
            <div className="hidden shrink-0 pb-1 @3xs:block">
              <Sparkline series={series} kind={seriesKind} tone={tone} />
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
