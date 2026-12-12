import { CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../cn';

export type NoticeTone = 'success' | 'info' | 'warning' | 'danger';

// Mixed from the plain tones, so they work under every theme: light, dark and the colours of a shop.
const TONE: Record<NoticeTone, { icon: LucideIcon; box: string; mark: string }> = {
  success: { icon: CircleCheck, box: 'border-success/60 from-success/18', mark: 'text-success' },
  info: { icon: Info, box: 'border-info/60 from-info/18', mark: 'text-info' },
  warning: { icon: TriangleAlert, box: 'border-warning/60 from-warning/18', mark: 'text-warning' },
  danger: { icon: CircleAlert, box: 'border-danger/60 from-danger/18', mark: 'text-danger' },
};

/** The frame of every message: a thick left edge and a tint that fades to the right. */
export const noticeBox = (tone: NoticeTone) =>
  cn('rounded-2xl border border-l-4 bg-surface bg-linear-to-r to-transparent to-75%', TONE[tone].box);

export interface NoticeProps extends Omit<ComponentProps<'div'>, 'title'> {
  tone: NoticeTone;
  title?: ReactNode;
  /** Already formatted, e.g. "2 นาทีที่แล้ว". */
  time?: ReactNode;
  /** Instead of the icon of the tone, e.g. <MessageSquare />. */
  icon?: ReactNode;
  close?: { label: string; onClick: () => void };
}

/** One message: a toast, an alert in a form, or a line in the list of notifications. */
export function Notice({ tone, title, time, icon, close, className, children, ...props }: NoticeProps) {
  const { icon: Icon, mark } = TONE[tone];
  return (
    <div
      className={cn(
        noticeBox(tone),
        'flex items-center gap-3 p-3 text-left text-sm text-foreground',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-10 shrink-0 place-items-center self-start rounded-full bg-surface/70 [&_svg]:size-5',
          mark,
        )}
      >
        {icon ?? <Icon />}
      </span>
      <div className="min-w-0 flex-1 break-words">
        {title ? <p className="text-base leading-snug font-semibold">{title}</p> : null}
        {children ? <div className="leading-relaxed">{children}</div> : null}
        {time ? <p className="mt-1 text-xs text-muted-foreground">{time}</p> : null}
      </div>
      {close ? (
        <button
          type="button"
          aria-label={close.label}
          onClick={close.onClick}
          className={cn(
            'grid size-11 shrink-0 place-items-center self-start rounded-control transition-colors hover:bg-current/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            mark,
          )}
        >
          <X aria-hidden className="size-5" />
        </button>
      ) : null}
    </div>
  );
}
