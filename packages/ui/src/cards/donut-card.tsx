import { Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { IconTile } from '../components/avatar';
import { Badge } from '../components/badge';
import { Card, CardBody, CardFooter, CardHeader } from '../components/card';
import { Skeleton } from '../components/skeleton';
import { cn } from '../cn';
import type { Tone } from '../tones';
import { CardContent, type CardState } from './state';

export interface DonutSlice {
  label: string;
  value: number;
  valueText: string;
  shareText: string;
}

// Fixed order: a slice keeps its colour whatever its size. At most 5; fold the rest into "other".
const SLICES: { fill: string; dot: string; tone: Tone }[] = [
  { fill: 'var(--chart-1)', dot: 'bg-chart-1', tone: 'primary' },
  { fill: 'var(--chart-2)', dot: 'bg-chart-2', tone: 'info' },
  { fill: 'var(--chart-3)', dot: 'bg-chart-3', tone: 'pink' },
  { fill: 'var(--chart-4)', dot: 'bg-chart-4', tone: 'warning' },
  { fill: 'var(--chart-5)', dot: 'bg-chart-5', tone: 'teal' },
];

export function DonutCard({
  title,
  subtitle,
  actions,
  slices,
  centerValue,
  centerLabel,
  insight,
  insightAction,
  ...state
}: CardState & {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  slices: DonutSlice[];
  centerValue: string;
  centerLabel: string;
  /** One sentence in the bar at the bottom. */
  insight?: string;
  insightAction?: ReactNode;
}) {
  const shown = slices.slice(0, SLICES.length).map((s, i) => ({ ...s, ...SLICES[i] }));
  const ready = !state.loading && shown.length > 0;
  return (
    <Card className="@container">
      <CardHeader title={title} subtitle={subtitle} actions={actions} />
      <CardBody>
        <CardContent
          state={state}
          isEmpty={shown.length === 0}
          skeleton={
            <div className="flex flex-1 flex-col items-center justify-center gap-6 @md:flex-row">
              <Skeleton className="size-44 rounded-pill" />
              <div className="flex w-full flex-1 flex-col gap-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-5 w-full" />
                ))}
              </div>
            </div>
          }
        >
          <div className="flex flex-1 flex-col items-center justify-center gap-6 @md:flex-row">
            <div aria-hidden className="relative size-48 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart accessibilityLayer={false}>
                  <Pie
                    data={shown}
                    dataKey="value"
                    nameKey="label"
                    innerRadius="76%"
                    outerRadius="100%"
                    startAngle={90}
                    endAngle={-270}
                    stroke="var(--surface)"
                    strokeWidth={2}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      const slice = payload?.[0]?.payload as DonutSlice | undefined;
                      if (!active || !slice) return null;
                      return (
                        <div className="rounded-control border border-border bg-surface px-3 py-2 text-xs whitespace-nowrap shadow-lg">
                          <p className="text-sm font-bold text-foreground tabular-nums">{slice.valueText}</p>
                          <p className="text-muted-foreground">{`${slice.label} · ${slice.shareText}`}</p>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 -z-0 grid place-content-center text-center">
                <span className="font-display text-xl font-extrabold text-foreground tabular-nums">
                  {centerValue}
                </span>
                <span className="text-xs text-muted-foreground">{centerLabel}</span>
              </div>
            </div>
            <ul className="w-full min-w-0 flex-1 divide-y divide-border">
              {shown.map((s) => (
                <li key={s.label} className="flex items-center gap-2.5 py-2.5 text-sm">
                  <span aria-hidden className={cn('size-2.5 shrink-0 rounded-xs', s.dot)} />
                  <span className="min-w-0 flex-1 truncate text-foreground">{s.label}</span>
                  <span className="font-bold text-foreground tabular-nums">{s.valueText}</span>
                  <Badge tone={s.tone} className="min-w-12 justify-center font-semibold tabular-nums">
                    {s.shareText}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </CardBody>
      {ready && insight ? (
        <CardFooter className="flex items-center gap-3 rounded-control bg-subtle px-3 py-2.5">
          <IconTile className="size-8 bg-lime/35 text-foreground [&_svg]:size-4">
            <Zap />
          </IconTile>
          <p className="min-w-0 flex-1 text-[0.8125rem]">{insight}</p>
          {insightAction}
        </CardFooter>
      ) : null}
    </Card>
  );
}
