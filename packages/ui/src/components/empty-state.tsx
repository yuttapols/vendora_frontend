import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../cn';
import { IconTile } from './avatar';

export interface EmptyStateProps {
  title: string;
  body?: string;
  icon?: ReactNode;
  /** The next step, e.g. "Add the first product". */
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, body, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-1 flex-col items-center justify-center gap-2 px-4 py-8 text-center',
        className,
      )}
    >
      <IconTile className="mb-1 size-12">{icon ?? <Inbox />}</IconTile>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {body ? <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
