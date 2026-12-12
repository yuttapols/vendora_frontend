import { Check, Circle } from 'lucide-react';
import { cn } from '../cn';

export interface ChecklistProps {
  items: readonly { label: string; met: boolean }[];
  /** Read out after each rule, since the icon and colour say nothing to a screen reader. */
  metLabel: string;
  missingLabel: string;
}

/** Rules that tick themselves off while the person types, e.g. those of a new password. */
export function Checklist({ items, metLabel, missingLabel }: ChecklistProps) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map(({ label, met }) => {
        const Icon = met ? Check : Circle;
        return (
          <li
            key={label}
            className={cn('flex items-center gap-1.5', met ? 'text-success' : 'text-muted-foreground')}
          >
            <Icon aria-hidden className={cn('size-3.5 shrink-0', met ? '' : 'p-0.5')} />
            {label} <span className="sr-only">{met ? metLabel : missingLabel}</span>
          </li>
        );
      })}
    </ul>
  );
}
