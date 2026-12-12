import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card } from '@vendora/ui';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../../lib/i18n';
import { errorText } from '../../lib/messages';
import { Loading } from '../settings/SettingsLayout';
import { consoleKeys, getSystem } from './api';
import { Stat } from './shared';

function Health({ status }: { status?: string }) {
  const { t } = useTranslation('console');
  const up = status === 'UP';
  return <Badge tone={up ? 'success' : 'danger'}>{t(up ? 'system.up' : 'system.down')}</Badge>;
}

export function SystemPage() {
  const { t } = useTranslation('console');
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: consoleKeys.system,
    queryFn: getSystem,
  });
  const megabytes = new Intl.NumberFormat(currentLocale(), {
    style: 'unit',
    unit: 'megabyte',
    maximumFractionDigits: 1,
  });
  const outbox = Object.entries(data?.outboxByStatus ?? {});

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <Button variant="secondary" className="self-end" disabled={isFetching} onClick={() => void refetch()}>
        <RefreshCw aria-hidden className="size-4" />
        {t('system.refresh')}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {errorText(error, t('failed'))}
        </p>
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={t('system.db')} value={<Health status={data.dbStatus} />} />
            <Stat label={t('system.redis')} value={<Health status={data.redisStatus} />} />
            <Stat
              label={t('system.dbSize')}
              value={megabytes.format((data.dbSizeBytes ?? 0) / (1024 * 1024))}
            />
            <Stat label={t('system.sse')} value={data.sseConnections ?? 0} />
          </div>
          <Card className="flex flex-col gap-3 p-4">
            <h2 className="text-base font-bold">{t('system.outbox')}</h2>
            {outbox.length ? (
              <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 text-sm">
                {outbox.map(([status, count]) => (
                  <div key={status} className="contents">
                    <dt className={status === 'DEAD' ? 'font-semibold text-danger' : 'text-muted-foreground'}>
                      {t(`system.outboxStatus.${status}`, { defaultValue: status })}
                    </dt>
                    <dd className="m-0 font-semibold tabular-nums">{count}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">{t('system.outboxEmpty')}</p>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
