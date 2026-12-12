import { useInfiniteQuery } from '@tanstack/react-query';
import { validation } from '@vendora/api-client';
import { formatDateTime } from '@vendora/i18n';
import {
  Button,
  Card,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@vendora/ui';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { errorText } from '../../lib/messages';
import { Loading } from '../settings/SettingsLayout';
import { consoleKeys, listAuditLogs } from './api';
import { PLATFORM_TZ } from './shared';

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
  const { data, error, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery({
    queryKey: consoleKeys.audit(filter),
    queryFn: ({ pageParam }) => listAuditLogs(pageParam ? { ...filter, cursor: pageParam } : filter),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last?.nextCursor || undefined,
  });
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
    <div className="flex flex-col gap-6">
      <PageHeader />
      <form role="search" onSubmit={onFilter} className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm">
          {t('audit.companyId')}
          <Input
            inputMode="numeric"
            maxLength={18}
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value.replace(/\D/g, ''))}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('audit.action')}
          <Input
            maxLength={50}
            autoCapitalize="characters"
            spellCheck={false}
            value={action}
            onChange={(e) => setAction(e.target.value.replace(/[^A-Za-z_]/g, ''))}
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

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {errorText(error, t('failed'))}
        </p>
      ) : null}
      {rows ? (
        <Card className="h-auto overflow-hidden p-0 md:p-0">
          <Table aria-label={t('audit.listLabel')} className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                <TableHead>{t('audit.columns.time')}</TableHead>
                <TableHead>{t('audit.columns.actor')}</TableHead>
                <TableHead>{t('audit.columns.action')}</TableHead>
                <TableHead>{t('audit.columns.entity')}</TableHead>
                <TableHead>{t('audit.columns.shop')}</TableHead>
                <TableHead>{t('audit.columns.ip')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    {a.createdAt ? formatDateTime(a.createdAt, locale, PLATFORM_TZ) : null}
                  </TableCell>
                  <TableCell>
                    {t(`audit.actorType.${a.actorType}`, { defaultValue: a.actorType ?? '' })}
                    {a.actorId ? ` #${a.actorId}` : null}
                  </TableCell>
                  <TableCell>
                    <code className="text-xs">{a.action}</code>
                  </TableCell>
                  <TableCell>
                    {a.entityType}
                    {a.entityId ? ` #${a.entityId}` : null}
                  </TableCell>
                  <TableCell>
                    {a.companyId ? (
                      <Link
                        to={`/console/shops/${a.companyId}`}
                        className="tap-target inline-block min-w-11 text-primary-readable hover:underline"
                      >
                        {`#${a.companyId}`}
                      </Link>
                    ) : null}
                  </TableCell>
                  <TableCell>{a.ip}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {rows.length ? null : (
            <p className="p-6 text-center text-sm text-muted-foreground">{t('audit.empty')}</p>
          )}
        </Card>
      ) : error ? null : (
        <Loading />
      )}
      {hasNextPage ? (
        <Button
          variant="secondary"
          className="self-center"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {t('audit.loadMore')}
        </Button>
      ) : rows?.length ? (
        <p className="text-center text-xs text-muted-foreground">{t('audit.end')}</p>
      ) : null}
    </div>
  );
}
