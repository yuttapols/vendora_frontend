import type { ReactNode } from 'react';
import { cn } from '../cn';

/** One grey block. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-control bg-muted motion-reduce:animate-none', className)} />
  );
}

/** Wraps the blocks of one card, so screen readers hear "loading" once. */
export function SkeletonGroup({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-label={label} className={cn('flex min-w-0 flex-1 flex-col', className)}>
      {children}
    </div>
  );
}
