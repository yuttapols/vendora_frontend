import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDate, formatDateTime, formatMoney } from '@vendora/i18n';
import { Button, buttonVariants, Card, CardHeader, Identity, popup, StatStrip, toast } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { Banknote, KeyRound, Store, Users } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { listState } from '../../app/list-state';
import { RefreshFailed } from '../../app/RefreshFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { currentLocale } from '../../lib/i18n';
import { errorText, msg } from '../../lib/messages';
import { StatusPage } from '../errors/StatusPage';
import { Pending } from '../settings/SettingsLayout';
import {
  activateCompany,
  consoleKeys,
  getCompany,
  listAuditLogs,
  resetOwnerPassword,
  suspendCompany,
  type AdminUser,
} from './api';
import { AuditAction, CompanyStatusBadge, PLATFORM_TZ, UserStatusBadge } from './shared';
import { SuspendDialog } from './SuspendDialog';

const ID = /^[1-9][0-9]{0,17}$/;

/** Shop admins by id, the active ones first. */
function adminsOf(staff: AdminUser[]): AdminUser[] {
  const active = (s: AdminUser) => (s.status === 'ACTIVE' ? 0 : 1);
  return staff
    .filter((s) => s.role === 'ADMIN_COMPANY')
    .sort((a, b) => active(a) - active(b) || (a.id ?? 0) - (b.id ?? 0));
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5 first:pt-0 last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-foreground">{children}</dd>
    </div>
  );
}

export function ShopDetailPage() {
  const { id: raw = '' } = useParams();
  if (!ID.test(raw)) return <StatusPage kind="notFound" />;
  return <ShopDetail id={Number(raw)} />;
}

function ShopDetail({ id }: { id: number }) {
  const { t } = useTranslation('console');
  const queryClient = useQueryClient();
  const locale = currentLocale();
  const [suspending, setSuspending] = useState(false);
  const query = useQuery({ queryKey: consoleKeys.company(id), queryFn: () => getCompany(id) });
  const { data } = query;
  const audit = useQuery({
    queryKey: consoleKeys.companyAudit(id),
    queryFn: () => listAuditLogs({ companyId: id }),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['console'] });
  };
  const suspend = useMutation({
    mutationFn: (reason: string) => suspendCompany(id, reason),
    onSuccess: async () => {
      setSuspending(false);
      toast.success(msg('success.company.suspended'));
      await refresh();
    },
    onError: (e) => toast.error(errorText(e, t('failed'))),
  });
  const activate = useMutation({
    mutationFn: () => activateCompany(id),
    onSuccess: async () => {
      toast.success(msg('success.company.activated'));
      await refresh();
    },
    onError: (e) => toast.error(errorText(e, t('failed'))),
  });
  const reset = useMutation({
    mutationFn: () => resetOwnerPassword(id),
    onSuccess: async () => {
      toast.success(msg('success.email.sent'));
      await queryClient.invalidateQueries({ queryKey: consoleKeys.companyAudit(id) });
    },
    onError: (e) => toast.error(errorText(e, t('failed'))),
  });

  if (!data?.company)
    return (
      <>
        <PageHeader subtitle="" />
        <Pending query={query} />
      </>
    );
  const c = data.company;
  const staff = data.staff ?? [];
  const owner = adminsOf(staff)[0];
  // The backend resets the first ACTIVE admin; an invited owner has no password yet.
  const canReset = owner?.status === 'ACTIVE';
  async function askReset() {
    const sure = await popup.confirm({
      title: t('reset.title'),
      body: t('reset.body', { email: owner?.email ?? '' }),
      confirmLabel: t('reset.confirm'),
    });
    if (sure) reset.mutate();
  }
  const invited = staff.filter((s) => s.status === 'INVITED').length;
  const suspended = c.status === 'SUSPENDED';
  const date = (iso?: string) => (iso ? formatDate(iso, locale, PLATFORM_TZ) : t('detail.empty'));

  return (
    <>
      <PageHeader
        title={c.name ?? ''}
        badge={<CompanyStatusBadge status={c.status} />}
        subtitle={`/s/${c.slug ?? ''}`}
        actions={
          <>
            <Button
              variant="secondary"
              disabled={!canReset || reset.isPending}
              onClick={() => void askReset()}
            >
              <KeyRound aria-hidden className="size-4" />
              {t('detail.resetOwner')}
            </Button>
            {suspended ? (
              <Button key="activate" disabled={activate.isPending} onClick={() => activate.mutate()}>
                {t('detail.activate')}
              </Button>
            ) : (
              <Button
                key="suspend"
                variant="secondary"
                className="text-danger"
                onClick={() => setSuspending(true)}
              >
                {t('detail.suspend')}
              </Button>
            )}
          </>
        }
      />

      <RefreshFailed query={query} />

      <StatStrip
        items={[
          {
            key: 'sales',
            label: t('detail.sales30d'),
            icon: <Banknote />,
            value: formatMoney(data.sales30dSatang ?? 0, locale),
          },
          {
            key: 'staff',
            label: t('detail.staffCount'),
            icon: <Users />,
            value: staff.length,
            note: invited ? t('detail.invitedCount', { count: invited }) : undefined,
          },
          {
            key: 'published',
            label: t('detail.published'),
            icon: <Store />,
            value: c.published ? t('detail.publishedYes') : t('detail.publishedNo'),
          },
        ]}
      />

      <div className="grid items-stretch gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title={t('detail.info')} subtitle={t('detail.summaryNote')} />
          <dl className="divide-y divide-border text-sm">
            <Row label={t('detail.owner')}>
              {owner ? (
                <Identity name={owner.fullName || owner.email || ''} note={owner.email} />
              ) : (
                t('detail.empty')
              )}
            </Row>
            <Row label={t('shops.columns.type')}>
              {c.shopType ? t(`shopType.${c.shopType}`) : t('detail.empty')}
            </Row>
            <Row label={t('detail.phone')}>{c.phone || t('detail.empty')}</Row>
            <Row label={t('detail.defaultLocale')}>
              {c.defaultLocale ? t(`locale.${c.defaultLocale}`) : t('detail.empty')}
            </Row>
            <Row label={t('detail.taxId')}>{c.taxId || t('detail.empty')}</Row>
            <Row label={t('detail.address')}>{c.address || t('detail.empty')}</Row>
            <Row label={t('detail.createdAt')}>{date(c.createdAt)}</Row>
            <Row label={t('detail.onboardedAt')}>{date(c.onboardingCompletedAt)}</Row>
            {suspended ? (
              <Row label={t('detail.suspendedReason')}>{c.suspendedReason || t('detail.empty')}</Row>
            ) : null}
          </dl>
        </Card>

        <DataTableCard
          className="lg:col-span-3"
          title={t('detail.staff')}
          subtitle={t('users.total', { count: staff.length })}
          rows={staff}
          rowKey={(s) => s.id ?? 0}
          empty={{ title: t('detail.noStaff') }}
          columns={[
            {
              key: 'fullName',
              header: t('users.fullName'),
              mobile: 'title',
              cell: (s) => <Identity name={s.fullName || s.email || ''} note={s.email} />,
            },
            {
              key: 'role',
              header: t('detail.role'),
              cell: (s) => (s.role ? t(`common:role.${s.role}`) : null),
            },
            {
              key: 'status',
              header: t('users.status'),
              mobile: 'aside',
              align: 'right',
              cell: (s) => <UserStatusBadge status={s.status} />,
            },
          ]}
        />
      </div>

      <DataTableCard
        className="h-auto"
        {...listState(audit, t)}
        title={t('detail.audit')}
        actions={
          <Link
            to={`/console/audit?companyId=${id}`}
            className={buttonVariants({ variant: 'soft', size: 'sm' })}
          >
            {t('detail.viewAllAudit')}
          </Link>
        }
        rows={(audit.data?.items ?? []).slice(0, 5)}
        rowKey={(a) => a.id ?? 0}
        empty={{ title: t('detail.noAudit') }}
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
            cell: (a) => t(`audit.actorType.${a.actorType}`, { defaultValue: a.actorType ?? '' }),
          },
          {
            key: 'time',
            header: t('audit.columns.time'),
            align: 'right',
            cell: (a) => (a.createdAt ? formatDateTime(a.createdAt, locale, PLATFORM_TZ) : null),
          },
        ]}
      />

      <SuspendDialog
        open={suspending}
        name={c.name ?? ''}
        pending={suspend.isPending}
        onOpenChange={setSuspending}
        onConfirm={(reason) => suspend.mutate(reason)}
      />
    </>
  );
}
