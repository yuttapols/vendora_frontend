import { formatMoney } from '@vendora/i18n';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  cn,
  CountBadge,
  FormField,
  IconTile,
  Input,
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  popup,
  Progress,
  SegmentedTabs,
  StatusPill,
  Switch,
  TrendBadge,
  type Tone,
  toast,
  LoadingDots,
} from '@vendora/ui';
import {
  ChartCard,
  DataTableCard,
  DonutCard,
  HighlightBanner,
  KpiCard,
  RankListCard,
  StockAlertCard,
  type DataColumn,
} from '@vendora/ui/cards';
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Citrus,
  CupSoda,
  Download,
  Drumstick,
  Ellipsis,
  Flame,
  IceCreamBowl,
  ListFilter,
  Milk,
  PackagePlus,
  Plus,
  Receipt,
  Salad,
  Soup,
  Sprout,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useParams } from 'react-router';
import en from '../../../locales/en/uikit.json';
import th from '../../../locales/th/uikit.json';
import type { MenuItem } from '../../layouts/menu';
import { PageHeader } from '../../layouts/PageHeader';
import { Shell } from '../../layouts/Shell';
import i18n, { currentLocale } from '../../lib/i18n';

// Texts come with this page, so the real app never downloads them.
for (const [locale, texts] of [
  ['th', th],
  ['en', en],
] as const) {
  i18n.addResourceBundle(locale, 'uikit', texts);
  i18n.addResourceBundle(locale, 'nav', { kit: texts.nav, group: texts.group }, true);
}

// Three keys are the real menu's, so the phone bar picks them.
const MENU: MenuItem[] = [
  { key: 'consoleDashboard', group: 'overview', labelKey: 'kit.overview', to: '/ui-kit', icon: 'dashboard' },
  {
    key: 'kitFoundation',
    group: 'foundation',
    labelKey: 'kit.foundation',
    to: '/ui-kit/foundation',
    icon: 'palette',
  },
  {
    key: 'consoleUsers',
    group: 'foundation',
    labelKey: 'kit.controls',
    to: '/ui-kit/controls',
    icon: 'controls',
  },
  {
    key: 'kitStates',
    group: 'cards',
    labelKey: 'kit.states',
    to: '/ui-kit/states',
    icon: 'states',
    children: [
      {
        key: 'kitLoading',
        group: 'cards',
        labelKey: 'kit.loading',
        to: '/ui-kit/states/loading',
        icon: 'states',
      },
      { key: 'kitEmpty', group: 'cards', labelKey: 'kit.empty', to: '/ui-kit/states/empty', icon: 'states' },
    ],
  },
  // The two looks a real menu also has: a number, and a page that comes later.
  { key: 'orders', group: 'sales', labelKey: 'orders', to: '/ui-kit', icon: 'orders', badge: 12 },
  { key: 'kitStock', group: 'sales', labelKey: 'stock', icon: 'stock', disabled: true },
];

const useKit = () => {
  const { t } = useTranslation('uikit');
  return { t, money: (baht: number) => formatMoney(Math.round(baht * 100), currentLocale()) };
};

/** The real shell around the kit, with a made-up user. */
export function UiKit() {
  const { t } = useKit();
  return (
    <Shell
      items={MENU}
      root={{ label: t('root'), to: '/ui-kit' }}
      user={{ name: t('user.name'), role: t('user.role') }}
      notifications={[
        {
          id: 1,
          tone: 'success',
          title: t('notify.order'),
          note: t('notify.orderNote'),
          time: t('notify.orderTime'),
        },
        {
          id: 2,
          tone: 'warning',
          title: t('notify.slip'),
          note: t('notify.slipNote'),
          time: t('notify.slipTime'),
        },
      ]}
      onLogout={() =>
        void popup.confirm({ title: i18n.t('account.logoutTitle'), body: i18n.t('account.logoutBody') })
      }
    >
      <Outlet />
    </Shell>
  );
}

function MoreButton() {
  const { t } = useKit();
  return (
    <Button variant="secondary" size="icon" aria-label={t('more')}>
      <Ellipsis aria-hidden className="size-4.5" />
    </Button>
  );
}

function RangeMenu() {
  const { t } = useKit();
  const [range, setRange] = useState('week');
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="secondary">
          <CalendarDays aria-hidden className="size-4 text-muted-foreground" />
          {t(`range.${range}`)}
          <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuRadioGroup value={range} onValueChange={setRange}>
          {['today', 'week', 'month'].map((r) => (
            <MenuRadioItem key={r} value={r}>
              {t(`range.${r}`)}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

const DAYS = [
  ['sat', 15320],
  ['sun', 13750],
  ['mon', 8420],
  ['tue', 9160],
  ['wed', 7980],
  ['thu', 11380],
  ['fri', 12840],
] as const;

interface Order {
  id: string;
  n: number;
  time: string;
  amount: number;
  payment: 'cash' | 'promptpay' | 'transfer';
  status: 'paid' | 'waiting' | 'cooking' | 'cancelled';
}
const ORDERS: Order[] = [
  { id: 'A042', n: 1, time: '12:48', amount: 240, payment: 'promptpay', status: 'waiting' },
  { id: 'A041', n: 2, time: '12:45', amount: 70, payment: 'cash', status: 'cooking' },
  { id: 'A040', n: 3, time: '12:39', amount: 135, payment: 'transfer', status: 'paid' },
  { id: 'A039', n: 4, time: '12:31', amount: 297, payment: 'promptpay', status: 'paid' },
  { id: 'A038', n: 5, time: '12:20', amount: 240, payment: 'cash', status: 'cancelled' },
];
const STATUS: Record<Order['status'], Tone> = {
  paid: 'success',
  waiting: 'warning',
  cooking: 'info',
  cancelled: 'danger',
};
const RANK_ICONS = [
  <Salad key={1} />,
  <Drumstick key={2} />,
  <Soup key={3} />,
  <IceCreamBowl key={4} />,
  <CupSoda key={5} />,
];
const RANK_TONES: Tone[] = ['success', 'warning', 'danger', 'pink', 'teal'];
const RANK = [
  [60, 68],
  [120, 31],
  [75, 42],
  [99, 27],
  [35, 61],
] as const;

type Mode = 'data' | 'loading' | 'empty';

/** All seven cards in the dashboard's grid: 12 columns, equal heights in each row. */
function Cards({ mode }: { mode: Mode }) {
  const { t, money } = useKit();
  const [period, setPeriod] = useState('day');
  const loading = mode === 'loading';
  const has = mode === 'data';
  const state = { loading, loadingLabel: i18n.t('loading') };
  const up = (value: string) => ({
    direction: 'up' as const,
    good: true,
    text: value,
    label: t('trend.up', { value }),
  });
  const total = DAYS.reduce((sum, [, v]) => sum + v, 0);
  const viewAll = (
    <Button variant="soft">
      {t('viewAll')}
      <ArrowRight aria-hidden className="size-4" />
    </Button>
  );

  const columns: DataColumn<Order>[] = [
    {
      key: 'order',
      header: t('table.order'),
      cell: (o) => <span className="font-mono font-bold text-foreground">{o.id}</span>,
    },
    {
      key: 'customer',
      header: t('table.customer'),
      mobile: 'title',
      cell: (o) => (
        <span className="flex items-center gap-3">
          <Avatar name={t(`table.n${o.n}`)} />
          <span className="font-semibold text-foreground">{t(`table.n${o.n}`)}</span>
        </span>
      ),
    },
    { key: 'items', header: t('table.items'), cell: (o) => t(`table.i${o.n}`) },
    { key: 'time', header: t('table.time'), cell: (o) => o.time },
    {
      key: 'amount',
      header: t('table.amount'),
      align: 'right',
      cell: (o) => <span className="font-bold text-foreground">{money(o.amount)}</span>,
    },
    { key: 'payment', header: t('table.payment'), cell: (o) => t(`donut.${o.payment}`) },
    {
      key: 'status',
      header: t('table.status'),
      mobile: 'aside',
      cell: (o) => <StatusPill tone={STATUS[o.status]}>{t(`table.${o.status}`)}</StatusPill>,
    },
  ];

  return (
    <div className="grid grid-cols-12 items-stretch gap-5 md:gap-6">
      <div className="col-span-12 xl:col-span-8">
        <ChartCard
          {...state}
          title={t('chart.title')}
          subtitle={t('chart.subtitle')}
          actions={
            <>
              <SegmentedTabs
                label={t('chart.period')}
                value={period}
                onChange={setPeriod}
                items={['day', 'month', 'year'].map((p) => ({ value: p, label: t(`chart.${p}`) }))}
              />
              <MoreButton />
            </>
          }
          stats={[
            { label: t('chart.sales'), value: money(total), tone: 'primary', trend: up('22.6%') },
            { label: t('chart.orders'), value: '493', tone: 'info', trend: up('14.2%') },
            { label: t('chart.average'), value: money(160), tone: 'teal', trend: up('7.4%') },
            {
              label: t('chart.customers'),
              value: '37',
              tone: 'pink',
              trend: {
                direction: 'down',
                good: false,
                text: '3.1%',
                label: t('trend.down', { value: '3.1%' }),
              },
            },
          ]}
          data={has ? DAYS.map(([d, value]) => ({ label: t(`days.${d}`), value })) : []}
          format={money}
          formatShort={(v) => (v ? `฿${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : '฿0')}
          seriesLabel={t('chart.series')}
          bestLabel={t('chart.best')}
          unitNote={t('chart.unit')}
          empty={{ title: t('empty.chart'), body: t('empty.chartBody') }}
        />
      </div>
      <div className="col-span-12 grid auto-rows-fr gap-5 md:grid-cols-3 md:gap-6 xl:col-span-4 xl:grid-cols-1">
        <KpiCard
          {...state}
          icon={<Wallet />}
          label={t('kpi.sales')}
          value={money(has ? 12840 : 0)}
          trend={has ? up('12.8%') : undefined}
          note={has ? t('trend.yesterday') : undefined}
          series={has ? DAYS.map(([, v]) => v) : undefined}
        />
        <KpiCard
          {...state}
          icon={<Receipt />}
          tone="info"
          label={t('kpi.orders')}
          value={has ? '84' : '0'}
          trend={has ? up('7.7%') : undefined}
          note={has ? t('trend.yesterday') : undefined}
          series={has ? [84, 88, 52, 58, 49, 78, 84] : undefined}
          seriesKind="bar"
        />
        <KpiCard
          {...state}
          icon={<Flame />}
          tone="warning"
          label={t('kpi.pending')}
          value={has ? '3' : '0'}
          note={has ? money(612) : undefined}
        />
      </div>

      <div className="col-span-12 lg:col-span-6">
        <RankListCard
          {...state}
          title={t('rank.title')}
          subtitle={t('rank.subtitle')}
          actions={viewAll}
          items={
            has
              ? RANK.map(([price, sold], i) => ({
                  id: i,
                  name: t(`rank.p${i + 1}`),
                  meta: `${t(`rank.c${i + 1}`)} · ${money(price)}`,
                  value: money(price * sold),
                  note: t('rank.sold', { count: sold }),
                  media: <IconTile tone={RANK_TONES[i]}>{RANK_ICONS[i]}</IconTile>,
                }))
              : []
          }
          empty={{
            title: t('empty.rank'),
            body: t('empty.rankBody'),
            action: (
              <Button>
                <Plus aria-hidden className="size-4" />
                {t('addProduct')}
              </Button>
            ),
          }}
        />
      </div>
      <div className="col-span-12 lg:col-span-6">
        <DonutCard
          {...state}
          title={t('donut.title')}
          subtitle={t('donut.subtitle')}
          actions={<MoreButton />}
          centerValue={`฿${(total / 1000).toFixed(1)}k`}
          centerLabel={t('donut.total')}
          slices={
            has
              ? [
                  ['promptpay', 0.52],
                  ['cash', 0.31],
                  ['transfer', 0.17],
                ].map(([key, share]) => ({
                  label: t(`donut.${key}`),
                  value: Number(share),
                  valueText: money(total * Number(share)),
                  shareText: `${Math.round(Number(share) * 100)}%`,
                }))
              : []
          }
          insight={t('donut.insight')}
          insightAction={
            <Button variant="ghost" size="sm" className="text-primary-readable">
              {t('details')}
            </Button>
          }
          empty={{
            title: t('empty.donut'),
            body: t('empty.donutBody'),
            action: <Button variant="secondary">{t('empty.setPayment')}</Button>,
          }}
        />
      </div>

      <div className="col-span-12">
        <HighlightBanner
          {...state}
          eyebrow={t('banner.eyebrow')}
          value={money(276420)}
          goalText={t('banner.goal', { goal: money(300000) })}
          percent={92}
          progressLabel={t('banner.progress')}
          leftText={t('banner.reached', { percent: 92 })}
          rightText={t('banner.left', { amount: money(23580) })}
          status={
            <>
              <TrendingUp aria-hidden />
              {t('banner.onTrack')}
            </>
          }
          minis={[
            { label: t('banner.visits'), value: '4,820', note: t('banner.visitsNote') },
            { label: t('banner.average'), value: money(160), note: t('banner.averageNote') },
          ]}
          chartTitle={t('banner.chart')}
          bars={
            has
              ? DAYS.map(([d, value]) => ({
                  label: t(`days.${d}`),
                  value,
                  valueText: `฿${(value / 1000).toFixed(1)}k`,
                }))
              : []
          }
          action={
            <Button variant="lime">
              {t('banner.cta')}
              <ArrowRight aria-hidden className="size-4" />
            </Button>
          }
          empty={{
            title: t('empty.banner'),
            body: t('empty.bannerBody'),
            action: <Button variant="lime">{t('empty.setTarget')}</Button>,
          }}
        />
      </div>

      <div className="col-span-12">
        <DataTableCard
          {...state}
          title={t('table.title')}
          subtitle={has ? t('table.subtitle') : undefined}
          actions={
            <>
              <Button variant="secondary">
                <ListFilter aria-hidden className="size-4" />
                {t('filter')}
              </Button>
              <Button variant="soft">{t('viewAll')}</Button>
            </>
          }
          columns={columns}
          rows={has ? ORDERS : []}
          rowKey={(o) => o.id}
          onRowClick={() => {}}
          rowLabel={(o) => t('table.open', { id: o.id })}
          empty={{
            title: t('empty.table'),
            body: t('empty.tableBody'),
            action: <Button variant="secondary">{t('empty.share')}</Button>,
          }}
        />
      </div>

      <div className="col-span-12">
        <StockAlertCard
          {...state}
          title={t('stock.title')}
          subtitle={has ? t('stock.subtitle') : undefined}
          items={
            has
              ? [
                  {
                    id: 1,
                    name: t('stock.s1'),
                    meta: t('stock.left', { left: 2, full: 30, unit: t('stock.kg') }),
                    level: 'critical',
                    levelText: t('stock.critical'),
                    percent: 7,
                    media: (
                      <IconTile tone="success">
                        <Sprout />
                      </IconTile>
                    ),
                  },
                  {
                    id: 2,
                    name: t('stock.s2'),
                    meta: t('stock.left', { left: 3, full: 20, unit: t('stock.kg') }),
                    level: 'low',
                    levelText: t('stock.low'),
                    percent: 15,
                    media: (
                      <IconTile tone="warning">
                        <Citrus />
                      </IconTile>
                    ),
                  },
                  {
                    id: 3,
                    name: t('stock.s3'),
                    meta: t('stock.left', { left: 5, full: 24, unit: t('stock.bottle') }),
                    level: 'low',
                    levelText: t('stock.low'),
                    percent: 21,
                    media: (
                      <IconTile tone="info">
                        <Milk />
                      </IconTile>
                    ),
                  },
                ]
              : []
          }
          info={{ title: t('stock.infoTitle'), text: t('stock.infoText') }}
          action={
            <Button variant="secondary">
              <PackagePlus aria-hidden className="size-4" />
              {t('stock.action')}
            </Button>
          }
          empty={{ title: t('empty.stock'), body: t('empty.stockBody') }}
        />
      </div>
    </div>
  );
}

export function Overview() {
  const { t } = useKit();
  return (
    <>
      <PageHeader
        subtitle={<StatusPill tone="warning">{t('sample')}</StatusPill>}
        actions={
          <>
            <RangeMenu />
            <Button variant="secondary">
              <Download aria-hidden className="size-4" />
              {t('export')}
            </Button>
            <Button>
              <Plus aria-hidden className="size-4" />
              {t('addProduct')}
            </Button>
          </>
        }
      />
      <Cards mode="data" />
    </>
  );
}

export function States() {
  const { state } = useParams();
  return (
    <>
      <PageHeader />
      <Cards mode={state === 'empty' ? 'empty' : 'loading'} />
    </>
  );
}

const SWATCHES = {
  surfaces: ['background', 'surface', 'subtle', 'muted', 'border', 'sidebar', 'sidebar-active'],
  brand: ['primary', 'primary-hover', 'primary-soft', 'lime', 'banner-from', 'banner-to'],
  status: [
    'success-mark',
    'success-soft',
    'warning-mark',
    'warning-soft',
    'info-mark',
    'info-soft',
    'danger-mark',
    'danger-soft',
  ],
  charts: ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-bar'],
};

export function Foundation() {
  const { t } = useKit();
  return (
    <>
      <PageHeader />
      <div className="grid gap-6 lg:grid-cols-2">
        {Object.entries(SWATCHES).map(([group, names]) => (
          <Card key={group}>
            <CardHeader title={t(`foundation.${group}`)} />
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {names.map((name) => (
                <li key={name} className="text-xs">
                  <span
                    className="mb-1.5 block h-14 rounded-control border border-border"
                    style={{ background: `var(--${name})` }}
                  />
                  <code className="font-mono">{name}</code>
                </li>
              ))}
            </ul>
          </Card>
        ))}
        <Card>
          <CardHeader title={t('foundation.type')} />
          <div className="flex flex-col gap-4">
            <p className="font-display text-3xl leading-tight font-extrabold tracking-tight text-foreground">
              {t('foundation.typeTitle')}
            </p>
            <p className="font-display text-base font-bold text-foreground">{t('foundation.typeCard')}</p>
            <p className="text-sm">{t('foundation.typeBody')}</p>
            <p className="text-[0.8125rem] text-muted-foreground">{t('foundation.typeMuted')}</p>
            <p className="font-mono text-2xl font-bold text-foreground">{t('foundation.typeMono')}</p>
          </div>
        </Card>
        <Card>
          <CardHeader title={t('foundation.shape')} />
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            {(['card', 'control', 'pill'] as const).map((shape) => (
              <div
                key={shape}
                className={cn(
                  'grid min-h-24 place-items-center border border-border bg-subtle p-3 text-center text-[0.8125rem] font-medium text-foreground',
                  { card: 'rounded-card', control: 'rounded-control', pill: 'rounded-pill' }[shape],
                )}
              >
                {t(`foundation.${shape}`)}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </Card>
  );
}

export function Controls() {
  const { t } = useKit();
  const [view, setView] = useState('day');
  const [open, setOpen] = useState(true);
  return (
    <>
      <PageHeader />
      <div className="grid gap-6 lg:grid-cols-2">
        <Block title={t('controls.buttons')}>
          <Button>
            <Plus aria-hidden className="size-4" />
            {t('controls.primary')}
          </Button>
          <Button variant="secondary">{t('controls.secondary')}</Button>
          <Button variant="soft">{t('controls.soft')}</Button>
          <Button variant="ghost">{t('controls.ghost')}</Button>
          <Button variant="lime">{t('controls.lime')}</Button>
          <Button variant="danger">{t('controls.danger')}</Button>
          <Button disabled>{t('controls.disabled')}</Button>
          <MoreButton />
        </Block>
        <Block title={t('controls.segmented')}>
          <SegmentedTabs
            label={t('controls.segmented')}
            value={view}
            onChange={setView}
            items={['day', 'month', 'year'].map((p) => ({ value: p, label: t(`chart.${p}`) }))}
          />
        </Block>
        <Block title={t('controls.badges')}>
          {(['paid', 'waiting', 'cooking', 'cancelled'] as const).map((s) => (
            <StatusPill key={s} tone={STATUS[s]}>
              {t(`table.${s}`)}
            </StatusPill>
          ))}
          <TrendBadge direction="up" good text="12.8%" label={t('trend.up', { value: '12.8%' })} />
          <TrendBadge direction="down" good={false} text="3.1%" label={t('trend.down', { value: '3.1%' })} />
          <Badge tone="primary">{t('chart.best')}</Badge>
          <Badge>{t('controls.disabled')}</Badge>
          <CountBadge count={12} />
          <CountBadge count={120} />
        </Block>
        <Block title={t('controls.avatars')}>
          <Avatar name={t('user.name')} lime />
          {[1, 2, 3, 4, 5].map((n) => (
            <Avatar key={n} name={t(`table.n${n}`)} />
          ))}
          {RANK_ICONS.map((icon, i) => (
            <IconTile key={i} tone={RANK_TONES[i]}>
              {icon}
            </IconTile>
          ))}
        </Block>
        <Block title={t('controls.progress')}>
          <Progress value={72} label={t('controls.progress')} />
          <Progress value={48} tone="success" label={t('table.paid')} />
          <Progress value={21} tone="warning" label={t('stock.low')} />
          <Progress value={7} tone="danger" label={t('stock.critical')} />
        </Block>
        <Block title={t('controls.popups')}>
          <Button
            variant="secondary"
            onClick={() =>
              void popup.confirm({
                title: t('controls.confirmTitle'),
                body: t('controls.confirmBody'),
                confirmLabel: t('controls.danger'),
                danger: true,
              })
            }
          >
            {t('controls.confirm')}
          </Button>
          {(['success', 'info', 'warning', 'error'] as const).map((kind) => (
            <Button key={kind} variant="secondary" onClick={() => toast[kind](t(`toast.${kind}Text`))}>
              {t(`toast.${kind}`)}
            </Button>
          ))}
        </Block>
        <Block title={t('controls.loading')}>
          <LoadingDots label={i18n.t('loading')} />
        </Block>
        <Card className="lg:col-span-2">
          <CardHeader title={t('controls.forms')} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <FormField required label={t('controls.name')} hint={t('controls.nameHint')}>
              <Input maxLength={120} defaultValue={t('controls.nameValue')} />
            </FormField>
            <FormField
              optional={t('common:optional')}
              label={t('controls.phone')}
              error={t('controls.phoneError')}
            >
              <Input type="tel" inputMode="numeric" maxLength={10} defaultValue="08123" />
            </FormField>
            <label className="flex items-center justify-between gap-3 text-sm font-medium text-foreground">
              {t('controls.open')}
              <Switch checked={open} onCheckedChange={setOpen} />
            </label>
          </div>
        </Card>
      </div>
    </>
  );
}
