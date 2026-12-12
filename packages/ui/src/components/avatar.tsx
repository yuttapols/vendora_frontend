import { cn } from '../cn';
import { initialsOf } from '../text';
import { TONE_SOFT, type Tone } from '../tones';

const TONES: Tone[] = ['primary', 'teal', 'pink', 'warning', 'info', 'danger', 'success'];

/** The same name always gets the same pastel. */
function toneOf(name: string): Tone {
  let hash = 0;
  for (const c of name) hash = (hash * 31 + (c.codePointAt(0) ?? 0)) % 9973;
  return TONES[hash % TONES.length] ?? 'primary';
}

/** Initials in a circle. Decorative: the name is always written next to it. */
export function Avatar({
  name,
  lime = false,
  className,
}: {
  name: string;
  /** The signed-in user. */
  lime?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-pill text-xs font-bold',
        lime ? 'bg-lime text-on-lime' : TONE_SOFT[toneOf(name)],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

/** Rounded square behind an icon. */
export function IconTile({
  tone = 'primary',
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-control [&_svg]:size-5',
        TONE_SOFT[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
