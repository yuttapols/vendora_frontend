import { useInfiniteQuery } from '@tanstack/react-query';
import { validation } from '@vendora/api-client';
import { formatDateTime } from '@vendora/i18n';
import { Button, Input } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { Pending } from '../settings/SettingsLayout';
import { consoleKeys, listAuditLogs } from './api';
import { AuditAction, PLATFORM_TZ } from './shared';

/** Newest first; "load more" follows the server's cursor. Filters live in the URL. */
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
      {rows ? (
        <DataTableCard
          className="h-auto"
          title={t('audit.listLabel')}
          toolbar={
            <form role="search" onSubmit={onFilter} className="flex flex-wrap gap-2.5">
              <Input
                aria-label={t('audit.companyId')}
                placeholder={t('audit.companyId')}
                inputMode="numeric"
                maxLength={18}
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value.replace(/\D/g, ''))}
                className="w-32 text-sm max-sm:flex-1 pointer-coarse:text-base"
              />
              <Input
                aria-label={t('audit.action')}
                placeholder={t('audit.actionExample')}
                maxLength={50}
                autoCapitalize="characters"
                spellCheck={false}
                value={action}
                onChange={(e) => setAction(e.target.value.replace(/[^A-Za-z_]/g, ''))}
                className="w-64 text-sm max-sm:flex-1 pointer-coarse:text-base"
              />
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
          rows={rows}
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
                ) : null,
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
            ) : rows.length ? (
              <p className="text-center text-xs text-muted-foreground">{t('audit.end')}</p>
            ) : undefined
          }
        />
      ) : (
        <Pending query={query} />
      )}
    </>
  );
}
