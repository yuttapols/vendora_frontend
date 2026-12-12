import type { ReactNode } from 'react';
import { EmptyState, type EmptyStateProps } from '../components/empty-state';
import { SkeletonGroup } from '../components/skeleton';

/** Every data card takes these: what to show while loading and when there is nothing yet. */
export interface CardState {
  loading?: boolean;
  /** Translated "loading" text, read out by screen readers. */
  loadingLabel?: string;
  empty?: EmptyStateProps;
}

/** Loading → skeleton, nothing → empty state, otherwise the content. */
export function CardContent({
  state: { loading, loadingLabel = '', empty },
  isEmpty,
  skeleton,
  children,
}: {
  state: CardState;
  isEmpty: boolean;
  skeleton: ReactNode;
  children: ReactNode;
}) {
  if (loading) return <SkeletonGroup label={loadingLabel}>{skeleton}</SkeletonGroup>;
  if (isEmpty && empty) return <EmptyState {...empty} />;
  return children;
}
