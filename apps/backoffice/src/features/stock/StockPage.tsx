import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { validation, type StockRow } from '@vendora/api-client';
import { Button, NativeSelect, Notice, StatusPill } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { History } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { listState } from '../../app/list-state';
import { RefreshFailed } from '../../app/RefreshFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { useAuth } from '../../lib/auth-store';
import { hasPermission } from '../../lib/capabilities';
import { currentLocale } from '../../lib/i18n';
import { Thumb } from '../catalog/shared';
import { SearchForm } from '../console/shared';
import { AdjustStockDialog } from './AdjustStockDialog';
import { countLowStock, listStock, STOCK_PAGE_SIZE, stockKeys } from './api';
import './locales';

type ListQuery = ReturnType<typeof validation.stockListQuery.parse>;

function toParams(q: Partial<ListQuery>): URLSearchParams {
  const params = new URLSearchParams();
  if (q.q) params.set('q', q.q);
  if (q.lowOnly) params.set('lowOnly', 'true');
  if (q.page) params.set('page', String(q.page));
  return params;
}

export function StockLevel({ row }: { row: Pick<StockRow, 'soldOut' | 'lowStock'> }) {
  const { t } = useTranslation('stock');
  if (row.soldOut) return <StatusPill tone="danger">{t('level.soldOut')}</StatusPill>;
  if (row.lowStock) return <StatusPill tone="warning">{t('level.low')}</StatusPill>;
  return <StatusPill tone="success">{t('level.ok')}</StatusPill>;
}

/** Tracked products with what is left; restock and adjust need ADJUST_STOCK from /auth/me (design §7). */
export function StockPage() {
  const { t } = useTranslation('stock');
  const canAdjust = useAuth((s) => hasPermission(s.me, 'ADJUST_STOCK'));
  const [params, setParams] = useSearchParams();
  const query = validation.stockListQuery.parse(Object.fromEntries(params));
  const [search, setSearch] = useState(query.q ?? '');
  const [adjusting, setAdjusting] = useState<StockRow | null>(null);
  const result = useQuery({
    queryKey: stockKeys.list(query),
    queryFn: () => listStock(query),
    placeholderData: keepPreviousData,
  });
  const low = useQuery({ queryKey: stockKeys.lowCount, queryFn: countLowStock });
  const { data } = result;
  const locale = currentLocale();

  function update(patch: Partial<ListQuery>) {
    setParams(toParams({ ...query, page: 0, ...patch }));
  }
  function onSearch(e: FormEvent) {
    e.preventDefault();
    update({ q: validation.stockListQuery.parse({ q: search }).q });
  }

  const total = data?.totalItems ?? 0;
  const pages = Math.max(1, Math.ceil(total / STOCK_PAGE_SIZE));
  const page = query.page;

  return (
    <>
      <PageHeader
        actions={
          <Button asChild variant="secondary">
            <Link to="/stock/history">
              <History aria-hidden className="size-4" />
              {t('history.open')}
            </Link>
          </Button>
        }
      />
      {low.data ? (
        <Notice tone="warning" title={t('lowNotice.title', { count: low.data })}>
          {query.lowOnly ? (
            t('lowNotice.showing')
          ) : (
            <button
              type="button"
              className="tap-target font-medium text-primary-readable underline"
              onClick={() => update({ lowOnly: true })}
            >
              {t('lowNotice.show')}
            </button>
          )}
        </Notice>
      ) : null}
      {!canAdjust ? <p className="text-sm text-muted-foreground">{t('readOnly')}</p> : null}
      <RefreshFailed query={result} />
      <DataTableCard
        className="h-auto"
        {...listState(result, t)}
        title={t('listLabel')}
        subtitle={data ? t('total', { count: total }) : undefined}
        toolbar={
          <div className="flex flex-wrap gap-2.5">
            <SearchForm
              label={t('searchLabel')}
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={setSearch}
              onSubmit={onSearch}
            />
            <NativeSelect
              aria-label={t('filter')}
              value={query.lowOnly ? 'low' : ''}
              onChange={(e) => update({ lowOnly: e.target.value === 'low' || undefined })}
              className="max-sm:flex-1"
            >
              <option value="">{t('filterAll')}</option>
              <option value="low">{t('filterLow')}</option>
            </NativeSelect>
          </div>
        }
        rows={data?.items ?? []}
        rowKey={(r) => r.productId}
        empty={{ title: query.q || query.lowOnly ? t('noMatch') : t('empty'), body: t('emptyBody') }}
        columns={[
          {
            key: 'product',
            header: t('columns.product'),
            mobile: 'title',
            cell: (r) => (
              <div className="flex min-w-0 items-center gap-3">
                <Thumb url={r.thumbnailUrl} />
                <span className="font-semibold break-words text-foreground">{r.name}</span>
              </div>
            ),
          },
          {
            key: 'level',
            header: t('columns.level'),
            mobile: 'aside',
            cell: (r) => <StockLevel row={r} />,
          },
          {
            key: 'qty',
            header: t('columns.qty'),
            align: 'right',
            cell: (r) => (
              <span className="font-semibold tabular-nums">{r.stockQty.toLocaleString(locale)}</span>
            ),
          },
          {
            key: 'threshold',
            header: t('columns.threshold'),
            align: 'right',
            cell: (r) => <span className="tabular-nums">{r.lowStockThreshold.toLocaleString(locale)}</span>,
          },
          {
            key: 'actions',
            header: <span className="lg:sr-only">{t('columns.actions')}</span>,
            align: 'right',
            cell: (r) => (
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                {canAdjust ? (
                  <Button
                    size="sm"
                    onClick={() => setAdjusting(r)}
                    aria-label={t('adjust.openOf', { name: r.name })}
                  >
                    {t('adjust.open')}
                  </Button>
                ) : null}
                <Button asChild size="sm" variant="ghost">
                  <Link
                    to={`/stock/history?${new URLSearchParams({ productId: String(r.productId) })}`}
                    aria-label={t('history.of', { name: r.name })}
                  >
                    {t('history.short')}
                  </Link>
                </Button>
              </div>
            ),
          },
        ]}
        footer={
          data ? (
            <nav
              className="flex items-center justify-end gap-2"
              aria-label={t('pageOf', { page: page + 1, pages })}
            >
              <span className="mr-auto text-[0.8125rem] text-muted-foreground">
                {t('pageOf', { page: page + 1, pages })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 0}
                onClick={() => update({ page: page - 1 })}
              >
                {t('prev')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page + 1 >= pages}
                onClick={() => update({ page: page + 1 })}
              >
                {t('next')}
              </Button>
            </nav>
          ) : undefined
        }
      />
      {canAdjust ? (
        <AdjustStockDialog row={adjusting} onOpenChange={(open) => !open && setAdjusting(null)} />
      ) : null}
    </>
  );
}
