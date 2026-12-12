import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { validation } from '@vendora/api-client';
import { formatDate } from '@vendora/i18n';
import { Button, Card, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@vendora/ui';
import { Plus, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { currentLocale } from '../../lib/i18n';
import { errorText } from '../../lib/messages';
import { Loading } from '../settings/SettingsLayout';
import { consoleKeys, listCompanies, PAGE_SIZE, type CompanyQuery } from './api';
import { CreateShopDialog } from './CreateShopDialog';
import { CompanyStatusBadge, PLATFORM_TZ, selectClass } from './shared';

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
  const { data, error } = useQuery({
    queryKey: consoleKeys.companies(query),
    queryFn: () => listCompanies(query),
    placeholderData: keepPreviousData,
  });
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
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{t('shops.total', { count: total })}</p>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden className="size-4" />
          {t('shops.create')}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <form role="search" onSubmit={onSearch} className="flex min-w-60 flex-1 gap-2">
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-muted-foreground">
            <Search aria-hidden className="size-4 shrink-0" />
            <input
              type="search"
              aria-label={t('shops.searchLabel')}
              placeholder={t('shops.searchPlaceholder')}
              maxLength={100}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm text-foreground outline-none"
            />
          </label>
          <Button type="submit" variant="secondary">
            {t('shops.search')}
          </Button>
        </form>
        <label className="flex items-center gap-2 text-sm">
          {t('shops.typeFilter')}
          <select
            className={selectClass}
            value={query.shopType ?? ''}
            onChange={(e) => update({ shopType: e.target.value || undefined })}
          >
            <option value="">{t('shops.all')}</option>
            <option value="RETAIL_QUEUE">{t('shopType.RETAIL_QUEUE')}</option>
            <option value="DINE_IN_TABLE">{t('shopType.DINE_IN_TABLE')}</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          {t('shops.statusFilter')}
          <select
            className={selectClass}
            value={query.status ?? ''}
            onChange={(e) => update({ status: e.target.value || undefined })}
          >
            <option value="">{t('shops.all')}</option>
            <option value="ACTIVE">{t('status.ACTIVE')}</option>
            <option value="PENDING_VERIFICATION">{t('status.PENDING_VERIFICATION')}</option>
            <option value="SUSPENDED">{t('status.SUSPENDED')}</option>
          </select>
        </label>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {errorText(error, t('failed'))}
        </p>
      ) : !data ? (
        <Loading />
      ) : (
        <Card className="overflow-hidden p-0">
          <Table aria-label={t('shops.listLabel')} className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead>{t('shops.columns.shop')}</TableHead>
                <TableHead>{t('shops.columns.type')}</TableHead>
                <TableHead>{t('shops.columns.status')}</TableHead>
                <TableHead>{t('shops.columns.owner')}</TableHead>
                <TableHead>{t('shops.columns.createdAt')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data.items ?? []).map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <Link
                        to={`/console/shops/${row.id}`}
                        className="tap-target font-semibold text-foreground hover:underline"
                      >
                        {row.name}
                      </Link>
                      <span className="text-xs text-muted-foreground">{`/s/${row.slug ?? ''}`}</span>
                    </div>
                  </TableCell>
                  <TableCell>{row.shopType ? t(`shopType.${row.shopType}`) : null}</TableCell>
                  <TableCell>
                    <CompanyStatusBadge status={row.status} />
                  </TableCell>
                  <TableCell className="break-all">{row.ownerEmail}</TableCell>
                  <TableCell>
                    {row.createdAt ? formatDate(row.createdAt, locale, PLATFORM_TZ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {data.items?.length ? null : (
            <p className="p-6 text-center text-sm text-muted-foreground">{t('shops.empty')}</p>
          )}
        </Card>
      )}

      <nav
        className="flex items-center justify-end gap-2"
        aria-label={t('shops.pageOf', { page: page + 1, pages })}
      >
        <span className="text-sm text-muted-foreground">{t('shops.pageOf', { page: page + 1, pages })}</span>
        <Button variant="secondary" size="sm" disabled={page <= 0} onClick={() => update({ page: page - 1 })}>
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

      <p className="text-xs text-muted-foreground">{t('shops.scopeNote')}</p>

      <CreateShopDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(id) => navigate(`/console/shops/${id}`)}
      />
    </div>
  );
}
