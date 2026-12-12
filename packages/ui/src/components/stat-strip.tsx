import type { ReactNode } from 'react';
import { cn } from '../cn';
import type { Tone } from '../tones';
import { IconTile } from './avatar';
import { Card, CardHeader } from './card';

export interface StatItem {
  key: string;
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
}

const COLUMNS: Record<number, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 xl:grid-cols-4',
};

/** Icon (2.5rem), its left edge and a gap; no icon between 640 and 1024px. */
const PAST_ICON = 'max-sm:pl-19 lg:pl-20';

/** Figures that belong together, in one card with thin lines between them. Two to four of them. */
export function StatStrip({
  title,
  subtitle,
  items,
  className,
}: {
  title?: string;
  subtitle?: string;
  items: StatItem[];
  className?: string;
}) {
  return (
    <Card className={cn('h-auto overflow-hidden p-0 md:p-0', className)}>
      {title ? (
        <CardHeader
          title={title}
          subtitle={subtitle}
          className="mb-0 border-b border-border px-5 pt-5 pb-4 md:px-6 md:pt-6"
        />
      ) : null}
      {/* The gap shows the background: that is the line between two figures. */}
      <dl className={cn('grid gap-px bg-border', COLUMNS[items.length])}>
        {items.map((s) => (
          // <dl> allows one <div> around a <dt>/<dd> pair, so the icon lives inside the <dt>.
          <div key={s.key} className={cn('relative bg-surface p-5 md:px-6', s.icon && PAST_ICON)}>
            <dt className="text-[0.8125rem] font-medium text-muted-foreground">
              {s.icon ? (
                <IconTile tone={s.tone} className="absolute top-5 left-5 sm:max-lg:hidden md:left-6">
                  {s.icon}
                </IconTile>
              ) : null}
              {s.label}
            </dt>
            <dd className="mt-0.5 font-display text-2xl leading-8 font-bold tracking-tight break-words text-foreground tabular-nums">
              {s.value}
            </dd>
            {s.note ? <dd className="mt-0.5 text-xs text-muted-foreground">{s.note}</dd> : null}
          </div>
        ))}
      </dl>
    </Card>
  );
}
