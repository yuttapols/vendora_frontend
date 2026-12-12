import { cn } from '../cn';
import { TONE_MARK, type Tone } from '../tones';

/** 0–100. `lime` and the pale track are for the dark banner. */
export function Progress({
  value,
  label,
  tone = 'primary',
  className,
}: {
  value: number;
  label: string;
  tone?: Tone | 'lime';
  className?: string;
}) {
  const percent = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={cn(
        'h-2 w-full overflow-hidden rounded-pill',
        tone === 'lime' ? 'bg-white/20' : 'bg-muted',
        className,
      )}
    >
      <div
        className={cn('h-full rounded-pill', tone === 'lime' ? 'bg-lime' : TONE_MARK[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
