import { Truck } from 'lucide-react';
import type { ReactNode } from 'react';
import { CountBadge, StatusPill } from '../components/badge';
import { Card, CardBody, CardFooter, CardHeader } from '../components/card';
import { Progress } from '../components/progress';
import { Skeleton } from '../components/skeleton';
import { TONE_SOFT } from '../tones';
import { CardContent, type CardState } from './state';

const LEVEL_TONE = { critical: 'danger', low: 'warning' } as const;

export interface StockItem {
  id: number | string;
  name: string;
  /** e.g. SKU · 8 of 120 left */
  meta: string;
  level: keyof typeof LEVEL_TONE;
  levelText: string;
  percent: number;
  media?: ReactNode;
}

export function StockAlertCard({
  title,
  subtitle,
  items,
  info,
  action,
  ...state
}: CardState & {
  title: string;
  subtitle?: string;
  items: readonly StockItem[];
  /** Blue box, e.g. the next delivery. */
  info?: { title: string; text: string };
  action?: ReactNode;
}) {
  const ready = !state.loading && items.length > 0;
  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={subtitle}
        actions={ready ? <CountBadge count={items.length} className={TONE_SOFT.danger} /> : null}
      />
      <CardBody>
        <CardContent
          state={state}
          isEmpty={items.length === 0}
          skeleton={
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-10" />
                    <Skeleton className="h-4 flex-1" />
                  </div>
                  <Skeleton className="h-2 w-full" />
                </div>
              ))}
            </div>
          }
        >
          <ul className="grid gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <li key={item.id} className="flex min-w-0 flex-col gap-3">
                <div className="flex items-center gap-3">
                  {item.media}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
                  </div>
                  <StatusPill tone={LEVEL_TONE[item.level]}>{item.levelText}</StatusPill>
                </div>
                <Progress
                  value={item.percent}
                  label={item.name}
                  tone={LEVEL_TONE[item.level]}
                  className="h-1.5"
                />
              </li>
            ))}
          </ul>
        </CardContent>
      </CardBody>
      {ready && (info || action) ? (
        <CardFooter className="flex flex-wrap items-center gap-3">
          {info ? (
            <div className="flex min-w-60 flex-1 gap-3 rounded-control bg-info-soft px-4 py-3 text-info">
              <Truck aria-hidden className="mt-0.5 size-4.5 shrink-0" />
              <div className="min-w-0 text-[0.8125rem]">
                <p className="text-sm font-semibold">{info.title}</p>
                <p className="text-body">{info.text}</p>
              </div>
            </div>
          ) : null}
          {action}
        </CardFooter>
      ) : null}
    </Card>
  );
}
