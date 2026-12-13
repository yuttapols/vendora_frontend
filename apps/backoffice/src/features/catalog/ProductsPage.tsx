import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { validation, type BulkAction, type BulkRequest, type ProductSummary } from '@vendora/api-client';
import { formatMoney } from '@vendora/i18n';
import { Button, NativeSelect, popup, toast } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { listState } from '../../app/list-state';
import { RefreshFailed } from '../../app/RefreshFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { errorText } from '../../lib/messages';
import { SearchForm } from '../console/shared';
import { bulkProducts, catalogKeys, listCategories, listProducts, PRODUCT_PAGE_SIZE } from './api';
import { AvailabilitySwitch, StockBadge, Thumb, useIsShopAdmin } from './shared';

type ListQuery = ReturnType<typeof validation.productListQuery.parse>;

function toParams(q: Partial<ListQuery>): URLSearchParams {
  const params = new URLSearchParams();
  if (q.q) params.set('q', q.q);
  if (q.categoryId) params.set('categoryId', String(q.categoryId));
  if (q.available !== undefined) params.set('available', String(q.available));
  if (q.lowStock) params.set('lowStock', 'true');
  if (q.page) params.set('page', String(q.page));
  return params;
}

/** Search, filters and page live in the URL, parsed by productListQuery so a tampered link sends nothing bad. */
export function ProductsPage() {
  const { t } = useTranslation('catalog');
  const isAdmin = useIsShopAdmin();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const query = validation.productListQuery.parse(Object.fromEntries(params));
  const [search, setSearch] = useState(query.q ?? '');
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [moveTo, setMoveTo] = useState('');
  const categories = useQuery({ queryKey: catalogKeys.categories, queryFn: listCategories });
  const result = useQuery({
    queryKey: catalogKeys.products(query),
    queryFn: () => listProducts(query),
    placeholderData: keepPreviousData,
  });
  const { data } = result;
  const rows = data?.items ?? [];
  const locale = currentLocale();
  const categoryName = new Map((categories.data ?? []).map((c) => [c.id, c.name]));

  const bulk = useMutation({
    mutationFn: (body: BulkRequest) => bulkProducts(body),
    onSuccess: async (affected) => {
      toast.success(t('bulk.done', { count: affected }));
      setSelected(new Set());
      setMoveTo('');
      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
    onError: (error) => toast.error(errorText(error, t('failed'))),
  });

  function update(patch: Partial<ListQuery>) {
    setSelected(new Set());
    setParams(toParams({ ...query, page: 0, ...patch }));
  }
  function onSearch(e: FormEvent) {
    e.preventDefault();
    update({ q: validation.productListQuery.parse({ q: search }).q });
  }
  function toggle(id: number) {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  }
  async function runBulk(action: BulkAction) {
    const ids = [...selected];
    if (action === 'DELETE') {
      const sure = await popup.confirm({
        title: t('bulk.deleteTitle', { count: ids.length }),
        body: t('bulk.deleteBody'),
        confirmLabel: t('delete'),
        danger: true,
      });
      if (!sure) return;
    }
    bulk.mutate(action === 'MOVE' ? { ids, action, categoryId: Number(moveTo) } : { ids, action });
  }

  const total = data?.totalItems ?? 0;
  const pages = Math.max(1, Math.ceil(total / PRODUCT_PAGE_SIZE));
  const page = query.page;
  const allOnPage = rows.length > 0 && rows.every((p) => selected.has(p.id));

  return (
    <>
      <PageHeader
        actions={
          isAdmin ? (
            <Button asChild>
              <Link to="/catalog/products/new">
                <Plus aria-hidden className="size-4" />
                {t('products.add')}
              </Link>
            </Button>
          ) : null
        }
      />
      <RefreshFailed query={result} />
      <DataTableCard
        className="h-auto"
        {...listState(result, t)}
        title={t('products.listLabel')}
        subtitle={data ? t('products.total', { count: total }) : undefined}
        toolbar={
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2.5">
              <SearchForm
                label={t('products.searchLabel')}
                placeholder={t('products.searchPlaceholder')}
                value={search}
                onChange={setSearch}
                onSubmit={onSearch}
              />
              <NativeSelect
                aria-label={t('products.categoryFilter')}
                value={query.categoryId ?? ''}
                onChange={(e) => update({ categoryId: e.target.value ? Number(e.target.value) : undefined })}
                className="max-sm:flex-1"
              >
                <option value="">{t('products.allCategories')}</option>
                {(categories.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label={t('products.availabilityFilter')}
                value={query.available === undefined ? '' : String(query.available)}
                onChange={(e) =>
                  update({ available: e.target.value === '' ? undefined : e.target.value === 'true' })
                }
                className="max-sm:flex-1"
              >
                <option value="">{t('products.anyAvailability')}</option>
                <option value="true">{t('products.forSale')}</option>
                <option value="false">{t('products.notForSale')}</option>
              </NativeSelect>
              <label className="inline-flex min-h-control items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={query.lowStock ?? false}
                  onChange={(e) => update({ lowStock: e.target.checked || undefined })}
                />
                {t('products.lowStockOnly')}
              </label>
            </div>
            {isAdmin && selected.size > 0 ? (
              <div
                role="group"
                aria-label={t('bulk.label')}
                className="flex flex-wrap items-center gap-2 rounded-control bg-muted px-3 py-2"
              >
                <span className="mr-auto text-sm font-medium">
                  {t('bulk.selected', { count: selected.size })}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={bulk.isPending}
                  onClick={() => void runBulk('ACTIVATE')}
                >
                  {t('bulk.activate')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={bulk.isPending}
                  onClick={() => void runBulk('DEACTIVATE')}
                >
                  {t('bulk.deactivate')}
                </Button>
                <NativeSelect
                  aria-label={t('bulk.moveTo')}
                  value={moveTo}
                  onChange={(e) => setMoveTo(e.target.value)}
                  className="max-sm:flex-1"
                >
                  <option value="">{t('bulk.moveTo')}</option>
                  {(categories.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={bulk.isPending || !moveTo}
                  onClick={() => void runBulk('MOVE')}
                >
                  {t('bulk.move')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="text-danger"
                  disabled={bulk.isPending}
                  onClick={() => void runBulk('DELETE')}
                >
                  {t('delete')}
                </Button>
              </div>
            ) : null}
          </div>
        }
        rows={rows}
        rowKey={(p) => p.id}
        empty={{
          title:
            query.q || query.categoryId || query.available !== undefined || query.lowStock
              ? t('products.noMatch')
              : t('products.empty'),
          action:
            isAdmin && !query.q ? (
              <Button asChild>
                <Link to="/catalog/products/new">{t('products.addFirst')}</Link>
              </Button>
            ) : undefined,
        }}
        columns={[
          ...(isAdmin
            ? [
                {
                  key: 'select',
                  header: (
                    <input
                      type="checkbox"
                      aria-label={t('bulk.selectPage')}
                      className="size-4 accent-primary"
                      checked={allOnPage}
                      onChange={() => setSelected(allOnPage ? new Set() : new Set(rows.map((p) => p.id)))}
                    />
                  ),
                  mobile: 'aside' as const,
                  className: 'w-10',
                  cell: (p: ProductSummary) => (
                    <input
                      type="checkbox"
                      aria-label={t('bulk.selectOne', { name: p.name })}
                      className="tap-target size-4 accent-primary"
                      checked={selected.has(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                  ),
                },
              ]
            : []),
          {
            key: 'product',
            header: t('fields.name'),
            mobile: 'title',
            cell: (p) => (
              <div className="flex min-w-0 items-center gap-3">
                <Thumb url={p.thumbnailUrl} />
                <div className="min-w-0">
                  <p className="font-semibold break-words text-foreground">
                    {isAdmin ? (
                      <Link to={`/catalog/products/${p.id}`} className="tap-target hover:underline">
                        {p.name}
                      </Link>
                    ) : (
                      p.name
                    )}
                  </p>
                  {p.sku ? <p className="text-xs break-all text-muted-foreground">{p.sku}</p> : null}
                </div>
              </div>
            ),
          },
          {
            key: 'category',
            header: t('fields.category'),
            cell: (p) => categoryName.get(p.categoryId) ?? '',
          },
          {
            key: 'price',
            header: t('fields.price'),
            align: 'right',
            cell: (p) => <span className="tabular-nums">{formatMoney(p.priceSatang, locale)}</span>,
          },
          {
            key: 'stock',
            header: t('fields.stock'),
            align: 'right',
            cell: (p) =>
              p.trackStock ? (
                <span className="inline-flex flex-wrap items-center justify-end gap-2">
                  <span className="tabular-nums">{p.stockQty.toLocaleString(locale)}</span>
                  <StockBadge soldOut={p.soldOut} lowStock={p.lowStock} />
                </span>
              ) : (
                <span className="text-muted-foreground">{t('stock.untracked')}</span>
              ),
          },
          {
            key: 'available',
            header: t('fields.available'),
            cell: (p) => <AvailabilitySwitch id={p.id} name={p.name} available={p.available} />,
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
    </>
  );
}
