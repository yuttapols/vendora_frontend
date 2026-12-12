import type { TFunction } from 'i18next';
import { LoadFailed } from './LoadFailed';

/** What a DataTableCard shows until its rows are there: a skeleton, or the error with a retry button. */
export function listState(
  query: { data: unknown; error: unknown; refetch: () => unknown },
  t: TFunction<never>,
) {
  return {
    loading: !query.data && !query.error,
    loadingLabel: t('common:loading'),
    error:
      !query.data && query.error ? (
        <LoadFailed error={query.error} onRetry={() => void query.refetch()} />
      ) : undefined,
  };
}
