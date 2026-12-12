import { useInfiniteQuery } from '@tanstack/react-query';
import { validation } from '@vendora/api-client';
import { formatDateTime } from '@vendora/i18n';
import { Button, Input } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { listState } from '../../app/list-state';
import { RefreshFailed } from '../../app/RefreshFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { consoleKeys, listAuditLogs } from './api';
import { AuditAction, PLATFORM_TZ } from './shared';

/** Newest first; "load more" follows the server's cursor. Filters live in the URL. */
const filterLabel = 'flex flex-col gap-1.5 text-[0.8125rem] font-medium text-foreground max-sm:basis-full';

export function AuditLogPage() {
  const [params, setParams] = useSearchParams();
  const filter = validation.auditLogQuery.parse(Object.fromEntries(params));
  // Remount on a new filter so the inputs always show what the URL says.
  return <AuditLog key={JSON.stringify(filter)} filter={filter} setParams={setParams} />;
}

function AuditLog({
  filter,
  setParams,
}: {
  filter: { companyId?: number; action?: string };
  setParams: (params: URLSearchParams) => void;
}) {
  const { t } = useTranslation('console');
  const locale = currentLocale();
  const [companyId, setCompanyId] = useState(filter.companyId ? String(filter.companyId) : '');
  const [action, setAction] = useState(filter.action ?? '');
  const query = useInfiniteQuery({
    queryKey: consoleKeys.audit(filter),
    queryFn: ({ pageParam }) => listAuditLogs(pageParam ? { ...filter, cursor: pageParam } : filter),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last?.nextCursor || undefined,
  });
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const rows = data?.pages.flatMap((p) => p?.items ?? []);

  function onFilter(e: FormEvent) {
    e.preventDefault();
    const next = validation.auditLogQuery.parse({
      companyId: companyId.trim(),
      action: action.trim().toUpperCase(),
    });
    const search = new URLSearchParams();
    if (next.companyId) search.set('companyId', String(next.companyId));
    if (next.action) search.set('action', next.action);
    setParams(search);
  }

  return (
    <>
      <PageHeader />
      <RefreshFailed query={query} />
      <DataTableCard
        className="h-auto"
        {...listState(query, t)}
        title={t('audit.listLabel')}
        toolbar={
          <form role="search" onSubmit={onFilter} className="flex flex-wrap items-end gap-2.5">
            <label className={filterLabel}>
              {t('audit.companyId')}
              <Input
                inputMode="numeric"
                maxLength={18}
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value.replace(/\D/g, ''))}
                className="w-full text-sm sm:w-32 pointer-coarse:text-base"
              />
            </label>
            <label className={filterLabel}>
              {t('audit.action')}
              <Input
                placeholder={t('audit.actionExample')}
                maxLength={50}
                autoCapitalize="characters"
                spellCheck={false}
                value={action}
                onChange={(e) => setAction(e.target.value.replace(/[^A-Za-z_]/g, ''))}
                className="w-full text-sm sm:w-64 pointer-coarse:text-base"
              />
            </label>
            <Button type="submit" variant="secondary">
              {t('audit.filter')}
            </Button>
            {filter.companyId || filter.action ? (
              <Button variant="ghost" onClick={() => setParams(new URLSearchParams())}>
                {t('audit.clear')}
              </Button>
            ) : null}
          </form>
        }
        rows={rows ?? []}
        rowKey={(a) => a.id ?? 0}
        empty={{ title: t('audit.empty') }}
        columns={[
          {
            key: 'action',
            header: t('audit.columns.action'),
            mobile: 'title',
            cell: (a) => <AuditAction action={a.action} />,
          },
          {
            key: 'actor',
            header: t('audit.columns.actor'),
            cell: (a) =>
              `${t(`audit.actorType.${a.actorType}`, { defaultValue: a.actorType ?? '' })}${a.actorId ? ` #${a.actorId}` : ''}`,
          },
          {
            key: 'entity',
            header: t('audit.columns.entity'),
            cell: (a) => `${a.entityType ?? ''}${a.entityId ? ` #${a.entityId}` : ''}`,
          },
          {
            key: 'shop',
            header: t('audit.columns.shop'),
            cell: (a) =>
              a.companyId ? (
                <Link
                  to={`/console/shops/${a.companyId}`}
                  className="tap-target inline-block min-w-11 font-medium text-primary-readable hover:underline"
                >
                  {`#${a.companyId}`}
                </Link>
              ) : (
                t('detail.empty')
              ),
          },
          { key: 'ip', header: t('audit.columns.ip'), cell: (a) => a.ip },
          {
            key: 'time',
            header: t('audit.columns.time'),
            align: 'right',
            cell: (a) => (a.createdAt ? formatDateTime(a.createdAt, locale, PLATFORM_TZ) : null),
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
                {t('audit.loadMore')}
              </Button>
            </div>
          ) : rows?.length ? (
            <p className="text-center text-xs text-muted-foreground">{t('audit.end')}</p>
          ) : undefined
        }
      />
    </>
  );
}
