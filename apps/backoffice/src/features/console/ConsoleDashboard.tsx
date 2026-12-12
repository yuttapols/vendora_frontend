import { useQuery } from '@tanstack/react-query';
import { formatDate, formatMoney } from '@vendora/i18n';
import {
  Badge,
  buttonVariants,
  Card,
  CardHeader,
  cn,
  IconTile,
  Identity,
  TONE_MARK,
  type Tone,
} from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { Ban, ChevronRight, ListOrdered, MailWarning, MailX, UtensilsCrossed } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { Pending } from '../settings/SettingsLayout';
import { consoleKeys, getDashboard, listCompanies, type ConsoleDashboard as Figures } from './api';
import { CompanyStatusBadge, COMPANY_TONE, PLATFORM_TZ } from './shared';

const STATUSES = ['ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED'] as const;
const SHOP_TYPES = [
  { key: 'RETAIL_QUEUE', icon: ListOrdered },
  { key: 'DINE_IN_TABLE', icon: UtensilsCrossed },
] as const;
const LATEST = 5;
const rowLink =
  'rounded-control transition-colors hover:bg-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

export function ConsoleDashboard() {
  const { t } = useTranslation('console');
  const query = useQuery({ queryKey: consoleKeys.dashboard, queryFn: getDashboard });
  const { data } = query;
  return (
    <>
      <PageHeader
        actions={
          <Link to="/console/shops" className={buttonVariants({ variant: 'primary' })}>
            {t('dashboard.viewShops')}
          </Link>
        }
      />
      {data ? (
        <div className="grid items-stretch gap-6 lg:grid-cols-3">
          <ShopsOverview data={data} />
          <SalesToday satang={data.todaySalesSatang ?? 0} />
          <LatestShops />
          <NeedsCare data={data} />
        </div>
      ) : (
        <Pending query={query} />
      )}
    </>
  );
}

/** How many shops there are, how they are doing and how they sell. Every part opens the matching list. */
function ShopsOverview({ data }: { data: Figures }) {
  const { t } = useTranslation('console');
  const locale = currentLocale();
  // The backend leaves out a status or type that has no shops.
  const count = (s: (typeof STATUSES)[number]) => data.byStatus?.[s] ?? 0;
  const total = Object.values(data.byStatus ?? {}).reduce((sum, n) => sum + n, 0);
  const fresh = data.newLast7Days ?? 0;
  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title={t('dashboard.allShops')}
        actions={
          fresh ? <Badge tone="success">{t('dashboard.newShops', { count: fresh })}</Badge> : undefined
        }
        className="mb-2"
      />
      <p className="flex items-baseline gap-2 text-foreground">
        <strong className="font-display text-5xl leading-none font-bold tracking-tight tabular-nums">
          {total.toLocaleString(locale)}
        </strong>
        <span className="text-sm text-muted-foreground">{t('dashboard.shopUnit')}</span>
      </p>

      <div aria-hidden className="mt-6 flex h-3 gap-0.5 overflow-hidden rounded-pill bg-muted">
        {STATUSES.filter(count).map((s) => (
          <span key={s} className={TONE_MARK[COMPANY_TONE[s]]} style={{ flexGrow: count(s) }} />
        ))}
      </div>
      <ul className="-mx-3 mt-2 grid grid-cols-3">
        {STATUSES.map((s) => (
          <li key={s}>
            <Link to={`/console/shops?status=${s}`} className={cn(rowLink, 'block h-full p-3')}>
              <span className="flex items-start gap-2 text-[0.8125rem] leading-5">
                <span
                  aria-hidden
                  className={cn('mt-1.5 size-2 shrink-0 rounded-pill', TONE_MARK[COMPANY_TONE[s]])}
                />
                {t(`status.${s}`)}
              </span>
              <span className="mt-0.5 block pl-4 font-display text-xl font-bold text-foreground tabular-nums">
                {count(s).toLocaleString(locale)}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <ul className="-mx-3 mt-auto grid border-t border-border pt-3 sm:grid-cols-2">
        {SHOP_TYPES.map(({ key, icon: Icon }) => (
          <li key={key}>
            <Link
              to={`/console/shops?shopType=${key}`}
              className={cn(rowLink, 'flex min-h-14 items-center gap-3 px-3 py-2')}
            >
              <IconTile>
                <Icon />
              </IconTile>
              <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
                {t(`shopType.${key}`)}
              </span>
              <span className="font-display text-xl font-bold text-foreground tabular-nums">
                {(data.byShopType?.[key] ?? 0).toLocaleString(locale)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** The one dark card of the page. */
function SalesToday({ satang }: { satang: number }) {
  const { t } = useTranslation('console');
  const locale = currentLocale();
  return (
    <section
      aria-labelledby="sales-today"
      className="flex flex-col rounded-card bg-linear-160 from-banner-from from-40% to-banner-to p-5 text-white md:p-6"
    >
      <h2 id="sales-today" className="font-display text-base leading-6 font-bold">
        {t('dashboard.todaySales')}
      </h2>
      <p className="text-[0.8125rem] leading-5 text-banner-text">
        {formatDate(new Date().toISOString(), locale, PLATFORM_TZ)}
      </p>
      <div className="mt-auto pt-10">
        <p className="font-display text-4xl leading-tight font-bold tracking-tight break-words tabular-nums">
          {formatMoney(satang, locale)}
        </p>
        <p className="mt-2 text-sm text-banner-text">
          {t(satang ? 'dashboard.salesNote' : 'dashboard.noSalesYet')}
        </p>
      </div>
    </section>
  );
}

function LatestShops() {
  const { t } = useTranslation('console');
  const locale = currentLocale();
  const query = useQuery({ queryKey: consoleKeys.companies({}), queryFn: () => listCompanies({}) });
  if (!query.data) {
    return (
      <Card className="lg:col-span-2">
        <CardHeader title={t('dashboard.latest')} />
        <Pending query={query} />
      </Card>
    );
  }
  return (
    <DataTableCard
      className="lg:col-span-2"
      title={t('dashboard.latest')}
      rows={(query.data.items ?? []).slice(0, LATEST)}
      rowKey={(s) => s.id ?? 0}
      empty={{ title: t('dashboard.noShops') }}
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
          key: 'createdAt',
          header: t('shops.columns.createdAt'),
          align: 'right',
          cell: (s) => (s.createdAt ? formatDate(s.createdAt, locale, PLATFORM_TZ) : null),
        },
      ]}
    />
  );
}

/** Things a person has to act on; quiet while the number is 0. */
function NeedsCare({ data }: { data: Figures }) {
  const { t } = useTranslation('console');
  const items: { key: string; count: number; to: string; tone: Tone; icon: typeof Ban }[] = [
    {
      key: 'pending',
      count: data.byStatus?.PENDING_VERIFICATION ?? 0,
      to: '/console/shops?status=PENDING_VERIFICATION',
      tone: 'warning',
      icon: MailWarning,
    },
    {
      key: 'suspended',
      count: data.byStatus?.SUSPENDED ?? 0,
      to: '/console/shops?status=SUSPENDED',
      tone: 'danger',
      icon: Ban,
    },
    {
      key: 'undelivered',
      count: data.outboxDead ?? 0,
      to: '/console/system',
      tone: 'danger',
      icon: MailX,
    },
  ];
  return (
    <Card>
      <CardHeader
        title={t('care.title')}
        subtitle={t(items.some((i) => i.count) ? 'care.some' : 'care.none')}
        className="mb-2"
      />
      <ul className="-mx-3">
        {items.map(({ key, count, to, tone, icon: Icon }) => (
          <li key={key}>
            <Link to={to} className={cn(rowLink, 'flex min-h-16 items-center gap-3 px-3 py-2')}>
              <IconTile tone={count ? tone : 'neutral'}>
                <Icon />
              </IconTile>
              <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{t(`care.${key}`)}</span>
              <span
                className={cn(
                  'font-display text-lg font-bold tabular-nums',
                  count ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {count}
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
