import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { validation } from '@vendora/api-client';
import { formatDate } from '@vendora/i18n';
import { Button, Identity, NativeSelect } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { Pending } from '../settings/SettingsLayout';
import { consoleKeys, listCompanies, PAGE_SIZE, type CompanyQuery } from './api';
import { CreateShopDialog } from './CreateShopDialog';
import { CompanyStatusBadge, PLATFORM_TZ, SearchForm } from './shared';

function toParams(q: CompanyQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (q.q) params.set('q', q.q);
  if (q.status) params.set('status', q.status);
  if (q.shopType) params.set('shopType', q.shopType);
  if (q.page) params.set('page', String(q.page));
  return params;
}

/** Search, filters and page live in the URL, parsed by consoleShopQuery so a tampered link sends nothing bad. */
export function ShopsPage() {
  const { t } = useTranslation('console');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const query = validation.consoleShopQuery.parse(Object.fromEntries(params));
  const [search, setSearch] = useState(query.q ?? '');
  const [creating, setCreating] = useState(false);
  const result = useQuery({
    queryKey: consoleKeys.companies(query),
    queryFn: () => listCompanies(query),
    placeholderData: keepPreviousData,
  });
  const { data } = result;
  const locale = currentLocale();

  function update(patch: CompanyQuery) {
    setParams(toParams({ ...query, page: 0, ...patch }));
  }
  function onSearch(e: FormEvent) {
    e.preventDefault();
    const q = validation.consoleShopQuery.parse({ q: search }).q;
    update({ q });
  }

  const total = data?.totalItems ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = query.page;

  return (
    <>
      <PageHeader
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden className="size-4" />
            {t('shops.create')}
          </Button>
        }
      />
      {data ? (
        <DataTableCard
          className="h-auto"
          title={t('shops.listLabel')}
          subtitle={t('shops.total', { count: total })}
          toolbar={
            <div className="flex flex-wrap gap-2.5">
              <SearchForm
                label={t('shops.searchLabel')}
                placeholder={t('shops.searchPlaceholder')}
                value={search}
                onChange={setSearch}
                onSubmit={onSearch}
              />
              <NativeSelect
                aria-label={t('shops.typeFilter')}
                value={query.shopType ?? ''}
                onChange={(e) => update({ shopType: e.target.value || undefined })}
                className="max-sm:flex-1"
              >
                <option value="">{t('shops.allTypes')}</option>
                <option value="RETAIL_QUEUE">{t('shopType.RETAIL_QUEUE')}</option>
                <option value="DINE_IN_TABLE">{t('shopType.DINE_IN_TABLE')}</option>
              </NativeSelect>
              <NativeSelect
                aria-label={t('shops.statusFilter')}
                value={query.status ?? ''}
                onChange={(e) => update({ status: e.target.value || undefined })}
                className="max-sm:flex-1"
              >
                <option value="">{t('shops.allStatuses')}</option>
                <option value="ACTIVE">{t('status.ACTIVE')}</option>
                <option value="PENDING_VERIFICATION">{t('status.PENDING_VERIFICATION')}</option>
                <option value="SUSPENDED">{t('status.SUSPENDED')}</option>
              </NativeSelect>
            </div>
          }
          rows={data.items ?? []}
          rowKey={(s) => s.id ?? 0}
          empty={{ title: t('shops.empty') }}
          columns={[
            {
              key: 'shop',
              header: t('shops.columns.shop'),
              mobile: 'title',
              cell: (s) => (
                <Identity name={s.name ?? ''} note={`/s/${s.slug ?? ''}`}>
                  <Link to={`/console/shops/${s.id}`} className="tap-target hover:underline">
                    {s.name}
                  </Link>
                </Identity>
              ),
            },
            {
              key: 'type',
              header: t('shops.columns.type'),
              cell: (s) => (s.shopType ? t(`shopType.${s.shopType}`) : null),
            },
            {
              key: 'status',
              header: t('shops.columns.status'),
              mobile: 'aside',
              cell: (s) => <CompanyStatusBadge status={s.status} />,
            },
            {
              key: 'owner',
              header: t('shops.columns.owner'),
              cell: (s) => <span className="break-all">{s.ownerEmail}</span>,
            },
            {
              key: 'createdAt',
              header: t('shops.columns.createdAt'),
              align: 'right',
              cell: (s) => (s.createdAt ? formatDate(s.createdAt, locale, PLATFORM_TZ) : null),
            },
          ]}
          footer={
            <nav
              className="flex items-center justify-end gap-2"
              aria-label={t('shops.pageOf', { page: page + 1, pages })}
            >
              <span className="mr-auto text-[0.8125rem] text-muted-foreground">
                {t('shops.pageOf', { page: page + 1, pages })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 0}
                onClick={() => update({ page: page - 1 })}
              >
                {t('shops.prev')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page + 1 >= pages}
                onClick={() => update({ page: page + 1 })}
              >
                {t('shops.next')}
              </Button>
            </nav>
          }
        />
      ) : (
        <Pending query={result} />
      )}

      <CreateShopDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(id) => navigate(`/console/shops/${id}`)}
      />
    </>
  );
}
