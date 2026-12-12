import { useQuery } from '@tanstack/react-query';
import { Button, StatStrip, StatusPill } from '@vendora/ui';
import { Clock, Database, HardDrive, MailCheck, MailX, Radio, RefreshCw, RotateCw, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { RefreshFailed } from '../../app/RefreshFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { Pending } from '../settings/SettingsLayout';
import { consoleKeys, getSystem } from './api';

function Health({ status }: { status?: string }) {
  const { t } = useTranslation('console');
  const up = status === 'UP';
  return <StatusPill tone={up ? 'success' : 'danger'}>{t(up ? 'system.up' : 'system.down')}</StatusPill>;
}

export function SystemPage() {
  const { t } = useTranslation('console');
  const query = useQuery({ queryKey: consoleKeys.system, queryFn: getSystem });
  const { data } = query;
  const megabytes = new Intl.NumberFormat(currentLocale(), {
    style: 'unit',
    unit: 'megabyte',
    maximumFractionDigits: 1,
  });
  // Always all four, so an empty outbox says 0 instead of nothing.
  const outbox = (['PENDING', 'FAILED', 'DEAD', 'SENT'] as const).map((status) => ({
    status,
    count: data?.outboxByStatus?.[status] ?? 0,
  }));
  const icon = { PENDING: <Clock />, FAILED: <RotateCw />, DEAD: <MailX />, SENT: <MailCheck /> };

  return (
    <>
      <PageHeader
        actions={
          <Button variant="secondary" disabled={query.isFetching} onClick={() => void query.refetch()}>
            <RefreshCw aria-hidden className="size-4" />
            {t('system.refresh')}
          </Button>
        }
      />
      <RefreshFailed query={query} />
      {data ? (
        <>
          <StatStrip
            title={t('system.health')}
            items={[
              {
                key: 'db',
                label: t('system.db'),
                icon: <Database />,
                value: <Health status={data.dbStatus} />,
              },
              {
                key: 'redis',
                label: t('system.redis'),
                icon: <Zap />,
                value: <Health status={data.redisStatus} />,
              },
              {
                key: 'size',
                label: t('system.dbSize'),
                icon: <HardDrive />,
                value: megabytes.format((data.dbSizeBytes ?? 0) / (1024 * 1024)),
              },
              { key: 'sse', label: t('system.sse'), icon: <Radio />, value: data.sseConnections ?? 0 },
            ]}
          />
          <StatStrip
            title={t('system.outbox')}
            subtitle={t('system.outboxNote')}
            items={outbox.map(({ status, count }) => ({
              key: status,
              label: t(`system.outboxStatus.${status}`),
              icon: icon[status],
              tone:
                status === 'DEAD' && count ? 'danger' : status === 'FAILED' && count ? 'warning' : 'neutral',
              value: count,
            }))}
          />
        </>
      ) : (
        <Pending query={query} />
      )}
    </>
  );
}
