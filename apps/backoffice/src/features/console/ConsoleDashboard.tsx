import { useQuery } from '@tanstack/react-query';
import { formatMoney } from '@vendora/i18n';
import { buttonVariants } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { errorText } from '../../lib/messages';
import { Loading } from '../settings/SettingsLayout';
import { consoleKeys, getDashboard } from './api';
import { Stat } from './shared';

const STATUSES = ['ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED'] as const;
const SHOP_TYPES = ['RETAIL_QUEUE', 'DINE_IN_TABLE'] as const;

export function ConsoleDashboard() {
  const { t } = useTranslation('console');
  const { data, error } = useQuery({ queryKey: consoleKeys.dashboard, queryFn: getDashboard });

  if (error) {
    return (
      <>
        <PageHeader />
        <p role="alert" className="text-sm text-danger">
          {errorText(error, t('failed'))}
        </p>
      </>
    );
  }
  if (!data) {
    return (
      <>
        <PageHeader />
        <Loading />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        actions={
          <Link to="/console/shops" className={buttonVariants({ variant: 'soft' })}>
            {t('dashboard.viewShops')}
          </Link>
        }
      />
      <div className="grid gap-6 sm:grid-cols-3">
        <Stat label={t('dashboard.newLast7Days')} value={data.newLast7Days ?? 0} />
        <Stat
          label={t('dashboard.todaySales')}
          value={formatMoney(data.todaySalesSatang ?? 0, currentLocale())}
        />
        <Stat
          label={t('dashboard.outboxDead')}
          value={data.outboxDead ?? 0}
          note={
            <Link
              to="/console/system"
              className="inline-flex min-h-11 items-center text-primary-readable hover:underline"
            >
              {t('dashboard.viewSystem')}
            </Link>
          }
        />
      </div>

      {/* The backend leaves out a status or type that has no shops. */}
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-base font-bold text-foreground">{t('dashboard.byStatus')}</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
          {STATUSES.map((s) => (
            <Link
              key={s}
              to={`/console/shops?status=${s}`}
              className="rounded-card transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Stat label={t(`status.${s}`)} value={data.byStatus?.[s] ?? 0} />
            </Link>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-base font-bold text-foreground">{t('dashboard.byShopType')}</h2>
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          {SHOP_TYPES.map((s) => (
            <Link
              key={s}
              to={`/console/shops?shopType=${s}`}
              className="rounded-card transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Stat label={t(`shopType.${s}`)} value={data.byShopType?.[s] ?? 0} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
