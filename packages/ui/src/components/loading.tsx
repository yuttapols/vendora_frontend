'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { cn } from '../cn';

const DOTS = ['bg-[#3D30EE] dark:bg-[#7A70FF]', 'bg-[#0075FF]', 'bg-[#00CFFF]'];

// How many LoadingDots a page shows itself; the overlay would only repeat them.
let placed = 0;
const listeners = new Set<() => void>();
const place = (change: number) => {
  placed += change;
  listeners.forEach((listener) => listener());
};
const onPlaced = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function Dots({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2.5">
      {DOTS.map((colour, i) => (
        <span
          key={colour}
          aria-hidden
          className={cn('size-4 animate-dot rounded-full', colour)}
          style={{ animationDelay: `${i * 0.16}s` }}
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Three dots in the place of something that is still loading. */
export function LoadingDots({ label }: { label: string }) {
  useEffect(() => {
    place(1);
    return () => place(-1);
  }, []);
  return <Dots label={label} />;
}

export interface LoadingOverlayProps {
  /** `activity` of @vendora/api-client. */
  activity: { current: () => 'idle' | 'read' | 'write'; subscribe: (listener: () => void) => () => void };
  label: string;
}

/**
 * Mount once per app: shows the dots for every API call. It fades in after a moment, so a quick answer
 * shows nothing. Saving blocks the page, against a second click; reading leaves it usable.
 */
export function LoadingOverlay({ activity, label }: LoadingOverlayProps) {
  const state = useSyncExternalStore(activity.subscribe, activity.current, () => 'idle' as const);
  const own = useSyncExternalStore(
    onPlaced,
    () => placed > 0,
    () => false,
  );
  if (state === 'idle' || own) return null;
  return (
    <div
      data-testid="loading-overlay"
      className={cn(
        'fixed inset-0 z-[70] grid animate-appear-late place-items-center',
        state === 'write' ? 'cursor-progress bg-background/50' : 'pointer-events-none',
      )}
    >
      <div className="rounded-2xl border border-border bg-surface px-8 py-7 shadow-xl">
        <Dots label={label} />
      </div>
    </div>
  );
}
