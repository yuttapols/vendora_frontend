import { useInfiniteQuery } from '@tanstack/react-query';
import { validation, type MovementQuery } from '@vendora/api-client';
import { formatDateTime } from '@vendora/i18n';
import { Button, Input, NativeSelect } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { listState } from '../../app/list-state';
import { RefreshFailed } from '../../app/RefreshFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { listMovements, stockKeys } from './api';
import './locales';

// Iteration 2 shops are Thai; the server reads from/to in the shop's own timezone.
const SHOP_TZ = 'Asia/Bangkok';
const REASONS = ['RESTOCK', 'ADJUST', 'ORDER_ACCEPTED', 'ORDER_CANCELLED'] as const;
const filterLabel = 'flex flex-col gap-1.5 text-[0.8125rem] font-medium text-foreground max-sm:basis-full';

type Filter = Omit<MovementQuery, 'cursor' | 'size'>;

/** Newest first; "load more" follows the server's cursor. Filters live in the URL. */
export function StockHistoryPage() {
  const [params, setParams] = useSearchParams();
  const filter = validation.stockMovementQuery.parse(Object.fromEntries(params));
  // Remount on a new filter so the inputs always show what the URL says.
  return <History key={JSON.stringify(filter)} filter={filter} setParams={setParams} />;
}

function History({ filter, setParams }: { filter: Filter; setParams: (params: URLSearchParams) => void }) {
  const { t } = useTranslation('stock');
  const locale = currentLocale();
  const [reason, setReason] = useState<string>(filter.reason ?? '');
  const [from, setFrom] = useState(filter.from ?? '');
  const [to, setTo] = useState(filter.to ?? '');
  const query = useInfiniteQuery({
    queryKey: stockKeys.movements(filter),
    queryFn: ({ pageParam }) => listMovements(pageParam ? { ...filter, cursor: pageParam } : filter),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last?.nextCursor || undefined,
  });
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const rows = data?.pages.flatMap((p) => p?.items ?? []);
  const productName = filter.productId ? rows?.[0]?.productName : undefined;

  function apply(next: Record<string, string | undefined>) {
    const parsed = validation.stockMovementQuery.parse(next);
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(parsed)) if (v !== undefined) search.set(k, String(v));
    setParams(search);
  }
  function onFilter(e: FormEvent) {
    e.preventDefault();
    apply({ productId: filter.productId ? String(filter.productId) : undefined, reason, from, to });
  }
  const signed = (n: number) => (n > 0 ? `+${n.toLocaleString(locale)}` : n.toLocaleString(locale));

  return (
    <>
      <PageHeader />
      <RefreshFailed query={query} />
      <DataTableCard
        className="h-auto"
        {...listState(query, t)}
        title={productName ? t('history.listOf', { name: productName }) : t('history.listLabel')}
        toolbar={
          <form role="search" onSubmit={onFilter} className="flex flex-wrap items-end gap-2.5">
            <label className={filterLabel}>
              {t('history.reason')}
              <NativeSelect
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full sm:w-48"
              >
                <option value="">{t('history.allReasons')}</option>
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {t(`reason.${r}`)}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className={filterLabel}>
              {t('history.from')}
              <Input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full text-sm sm:w-44 pointer-coarse:text-base"
              />
            </label>
            <label className={filterLabel}>
              {t('history.to')}
              <Input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => setTo(e.target.value)}
                className="w-full text-sm sm:w-44 pointer-coarse:text-base"
              />
            </label>
            <Button type="submit" variant="secondary">
              {t('history.filter')}
            </Button>
            {filter.productId || filter.reason || filter.from || filter.to ? (
              <Button variant="ghost" onClick={() => setParams(new URLSearchParams())}>
                {t('history.clear')}
              </Button>
            ) : null}
          </form>
        }
        rows={rows ?? []}
        rowKey={(r) => r.id}
        empty={{ title: t('history.empty') }}
        columns={[
          {
            key: 'product',
            header: t('columns.product'),
            mobile: 'title',
            cell: (r) => <span className="font-semibold break-words text-foreground">{r.productName}</span>,
          },
          {
            key: 'change',
            header: t('history.change'),
            mobile: 'aside',
            align: 'right',
            cell: (r) => (
              <span
                className={`font-semibold tabular-nums ${r.qtyChange < 0 ? 'text-danger' : 'text-success'}`}
              >
                {signed(r.qtyChange)}
              </span>
            ),
          },
          {
            key: 'after',
            header: t('history.after'),
            align: 'right',
            cell: (r) => <span className="tabular-nums">{r.qtyAfter.toLocaleString(locale)}</span>,
          },
          {
            key: 'reason',
            header: t('history.reason'),
            cell: (r) => t(`reason.${r.reason}`, { defaultValue: r.reason }),
          },
          {
            key: 'note',
            header: t('history.note'),
            cell: (r) => <span className="break-words">{r.note ?? ''}</span>,
          },
          { key: 'by', header: t('history.by'), cell: (r) => r.createdBy?.fullName ?? t('history.system') },
          {
            key: 'time',
            header: t('history.time'),
            align: 'right',
            cell: (r) => formatDateTime(r.createdAt, locale, SHOP_TZ),
          },
        ]}
        footer={
          hasNextPage ? (
            <div className="flex justify-center">
              <Button
                variant="secondary"
                size="sm"
                disabled={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
              >
                {t('history.loadMore')}
              </Button>
            </div>
          ) : rows?.length ? (
            <p className="text-center text-xs text-muted-foreground">{t('history.end')}</p>
          ) : undefined
        }
      />
    </>
  );
}
