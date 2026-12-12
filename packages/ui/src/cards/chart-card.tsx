import { useState, type ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendBadge, type Trend } from '../components/badge';
import { Card, CardBody, CardHeader } from '../components/card';
import { Skeleton } from '../components/skeleton';
import { cn } from '../cn';
import { TONE_MARK, type Tone } from '../tones';
import { CardContent, type CardState } from './state';

export interface ChartStat {
  label: string;
  value: string;
  tone?: Tone;
  trend?: Trend;
}

export interface ChartCardProps extends CardState {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Up to 4 numbers above the chart. */
  stats?: ChartStat[];
  data: { label: string; value: number }[];
  /** Full value, for the tooltip and the table. */
  format: (value: number) => string;
  /** Short value for the axis and the best bar, e.g. ฿12K. */
  formatShort?: (value: number) => string;
  seriesLabel: string;
  bestLabel: string;
  unitNote?: string;
}

const TICK = { fill: 'var(--muted-foreground)', fontSize: 12 };

/** Bars over time. The best one is lime and carries its value; the others show theirs on hover. */
export function ChartCard({
  title,
  subtitle,
  actions,
  stats = [],
  data,
  format,
  formatShort = format,
  seriesLabel,
  bestLabel,
  unitNote,
  ...state
}: ChartCardProps) {
  const [active, setActive] = useState<number | undefined>();
  const max = Math.max(0, ...data.map((d) => d.value));
  const best = data.findIndex((d) => d.value === max && max > 0);
  const bars = data.map((d, i) => ({
    ...d,
    fill: i === best ? 'var(--lime)' : i === active ? 'var(--primary)' : 'var(--chart-bar)',
    direct: i === best ? formatShort(d.value) : '',
  }));
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} actions={actions} />
      <CardBody>
        <CardContent
          state={state}
          isEmpty={data.length === 0}
          skeleton={
            <>
              <Skeleton className="h-24 w-full" />
              <div className="mt-6 flex min-h-56 flex-1 items-end gap-3">
                {[45, 60, 38, 72, 55, 80, 64].map((h, i) => (
                  <div key={i} className="flex h-full flex-1 items-end">
                    <Skeleton className={cn('w-full', SKELETON_BAR[h])} />
                  </div>
                ))}
              </div>
            </>
          }
        >
          {stats.length ? (
            <dl className="mb-4 grid grid-cols-2 overflow-hidden rounded-control bg-subtle lg:grid-cols-4">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="border-border px-4 py-3 not-first:border-l max-lg:odd:border-l-0 max-lg:nth-[n+3]:border-t"
                >
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <span aria-hidden className={cn('size-2 rounded-pill', TONE_MARK[s.tone ?? 'primary'])} />
                    {s.label}
                  </dt>
                  <dd className="mt-1 flex flex-col items-start gap-1">
                    <span className="font-display text-lg font-bold text-foreground tabular-nums">
                      {s.value}
                    </span>
                    {s.trend ? <TrendBadge {...s.trend} /> : null}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-xs bg-chart-bar" />
              {seriesLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-xs bg-lime" />
              {bestLabel}
            </span>
            {unitNote ? <span className="ml-auto text-xs">{unitNote}</span> : null}
          </div>
          <div aria-hidden className="relative min-h-60 flex-1">
            <div className="absolute inset-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={bars}
                  accessibilityLayer={false}
                  margin={{ top: 22, right: 4, bottom: 0, left: 0 }}
                  onMouseMove={(s) => setActive(s.isTooltipActive ? Number(s.activeTooltipIndex) : undefined)}
                  onMouseLeave={() => setActive(undefined)}
                >
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={TICK} tickMargin={10} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={TICK}
                    width={52}
                    tickFormatter={formatShort}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--subtle)' }}
                    content={({ active: shown, payload }) => {
                      const bar = payload?.[0]?.payload as (typeof bars)[number] | undefined;
                      if (!shown || !bar) return null;
                      return (
                        <div className="rounded-control border border-border bg-surface px-3 py-2 text-xs shadow-lg">
                          <p className="text-sm font-bold text-foreground tabular-nums">
                            {format(bar.value)}
                          </p>
                          <p className="text-muted-foreground">{bar.label}</p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="value" maxBarSize={28} radius={[5, 5, 0, 0]}>
                    <LabelList
                      dataKey="direct"
                      position="top"
                      fill="var(--foreground)"
                      fontSize={12}
                      fontWeight={700}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="sr-only">
            <table aria-label={title}>
              <tbody>
                {data.map((d, i) => (
                  <tr key={d.label}>
                    <th scope="row">{d.label}</th>
                    <td>
                      {format(d.value)}
                      {i === best ? ` ${bestLabel}` : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </CardBody>
    </Card>
  );
}

const SKELETON_BAR: Record<number, string> = {
  38: 'h-2/5',
  45: 'h-1/2',
  55: 'h-3/5',
  60: 'h-2/3',
  64: 'h-2/3',
  72: 'h-3/4',
  80: 'h-4/5',
};
