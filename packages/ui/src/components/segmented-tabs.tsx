import { RadioGroup } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '../cn';

/** Shared look, also used by link tabs (settings). */
export const segmentedList = 'inline-flex max-w-full gap-1 overflow-x-auto rounded-control bg-muted p-1';
export const segmentedItem = (active: boolean) =>
  cn(
    'tap-target inline-flex min-h-[calc(var(--control-h)-0.5rem)] shrink-0 items-center rounded-lg px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    active
      ? 'bg-surface font-semibold text-foreground shadow-card'
      : 'text-muted-foreground hover:text-foreground',
  );

/** Small switch between views of one card (week / month / year). One is always chosen. */
export function SegmentedTabs({
  label,
  items,
  value,
  onChange,
  className,
}: {
  label: string;
  items: { value: string; label: ReactNode }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <RadioGroup.Root
      aria-label={label}
      orientation="horizontal"
      value={value}
      onValueChange={onChange}
      className={cn(segmentedList, className)}
    >
      {items.map((item) => (
        <RadioGroup.Item key={item.value} value={item.value} className={segmentedItem(item.value === value)}>
          {item.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
