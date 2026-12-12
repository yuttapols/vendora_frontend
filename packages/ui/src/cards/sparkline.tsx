import type { Tone } from '../tones';

const STROKE: Record<'primary' | 'info' | 'teal' | 'pink', string> = {
  primary: 'var(--chart-1)',
  info: 'var(--chart-2)',
  teal: 'var(--chart-5)',
  pink: 'var(--chart-3)',
};
const colourOf = (tone: Tone) => STROKE[tone as keyof typeof STROKE] ?? STROKE.primary;

const W = 100;
const H = 40;

/** Shape of the trend only: the number beside it carries the value, so it is hidden from screen readers. */
export function Sparkline({ series, kind, tone }: { series: number[]; kind: 'line' | 'bar'; tone: Tone }) {
  if (series.length < 2) return null;
  const colour = colourOf(tone);
  const max = Math.max(...series);
  if (kind === 'bar') {
    return (
      <div aria-hidden className="flex h-10 w-24 items-end gap-0.5">
        {series.map((v, i) => (
          <span
            key={i}
            className="flex-1 rounded-t-xs"
            style={{
              height: `${Math.max(6, (v / (max || 1)) * 100)}%`,
              background: colour,
              opacity: i === series.length - 1 ? 1 : 0.35,
            }}
          />
        ))}
      </div>
    );
  }
  const min = Math.min(...series);
  const points = series.map((v, i) => [
    (i / (series.length - 1)) * W,
    H - 3 - ((v - min) / (max - min || 1)) * (H - 6),
  ]);
  const line = points.map(([x, y]) => `${x?.toFixed(1)},${y?.toFixed(1)}`).join(' L');
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className="h-10 w-24 overflow-visible"
    >
      <path d={`M${line} L${W},${H} L0,${H} Z`} fill={colour} opacity={0.1} />
      <path
        d={`M${line}`}
        fill="none"
        stroke={colour}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
