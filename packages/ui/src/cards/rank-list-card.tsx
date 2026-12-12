import type { ReactNode } from 'react';
import { cn } from '../cn';
import { Card, CardBody, CardHeader } from '../components/card';
import { Skeleton } from '../components/skeleton';
import { CardContent, type CardState } from './state';

export interface RankItem {
  id: number | string;
  name: string;
  /** e.g. category · price */
  meta: string;
  value: string;
  /** e.g. "68 sold" */
  note?: string;
  /** Picture or icon tile. */
  media?: ReactNode;
}

export function RankListCard({
  title,
  subtitle,
  actions,
  items,
  ...state
}: CardState & { title: string; subtitle?: string; actions?: ReactNode; items: RankItem[] }) {
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} actions={actions} />
      <CardBody>
        <CardContent
          state={state}
          isEmpty={items.length === 0}
          skeleton={[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-1 items-center gap-3 py-3">
              <Skeleton className="size-7" />
              <Skeleton className="size-10" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        >
          <ol className="flex flex-1 flex-col divide-y divide-border">
            {items.map((item, i) => (
              <li key={item.id} className="flex flex-1 items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span
                  className={cn(
                    'grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold',
                    i === 0 ? 'bg-lime text-on-lime' : 'bg-muted text-body',
                  )}
                >
                  {i + 1}
                </span>
                {item.media}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-sm font-bold text-foreground">{item.value}</p>
                  {item.note ? <p className="text-xs text-muted-foreground">{item.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </CardBody>
    </Card>
  );
}
