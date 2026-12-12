import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDate, formatDateTime, formatMoney } from '@vendora/i18n';
import {
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
} from '@vendora/ui';
import { KeyRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { currentLocale } from '../../lib/i18n';
import { errorText, msg } from '../../lib/messages';
import { initialOf } from '../../lib/text';
import { StatusPage } from '../errors/StatusPage';
import { Loading } from '../settings/SettingsLayout';
import {
  activateCompany,
  consoleKeys,
  getCompany,
  listAuditLogs,
  resetOwnerPassword,
  suspendCompany,
  type AdminUser,
} from './api';
import { CompanyStatusBadge, PLATFORM_TZ, Stat, UserStatusBadge } from './shared';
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
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="m-0 min-w-0 break-words">{children}</dd>
    </>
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
  const [dialog, setDialog] = useState<'suspend' | 'reset' | null>(null);
  const { data, error } = useQuery({ queryKey: consoleKeys.company(id), queryFn: () => getCompany(id) });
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
      setDialog(null);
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
      setDialog(null);
      toast.success(msg('success.email.sent'));
      await queryClient.invalidateQueries({ queryKey: consoleKeys.companyAudit(id) });
    },
    onError: (e) => toast.error(errorText(e, t('failed'))),
  });

  if (error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {errorText(error, t('failed'))}
      </p>
    );
  }
  if (!data?.company) return <Loading />;
  const c = data.company;
  const staff = data.staff ?? [];
  const owner = adminsOf(staff)[0];
  // The backend resets the first ACTIVE admin; an invited owner has no password yet.
  const canReset = owner?.status === 'ACTIVE';
  const invited = staff.filter((s) => s.status === 'INVITED').length;
  const suspended = c.status === 'SUSPENDED';
  const date = (iso?: string) => (iso ? formatDate(iso, locale, PLATFORM_TZ) : t('detail.empty'));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <nav className="text-sm text-muted-foreground" aria-label={t('detail.back')}>
        <Link to="/console/shops" className="inline-flex min-h-11 items-center hover:underline">
          {t('detail.back')}
        </Link>{' '}
        / {c.name}
      </nav>

      <header className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden
          className="flex size-14 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-on-primary"
        >
          {initialOf(c.name ?? '')}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-2xl font-bold">{c.name}</h2>
          <p className="text-sm text-muted-foreground">
            {[`/s/${c.slug ?? ''}`, c.shopType ? t(`shopType.${c.shopType}`) : '', date(c.createdAt)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <CompanyStatusBadge status={c.status} />
        <Button variant="secondary" disabled={!canReset} onClick={() => setDialog('reset')}>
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
            onClick={() => setDialog('suspend')}
          >
            {t('detail.suspend')}
          </Button>
        )}
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={t('detail.sales30d')} value={formatMoney(data.sales30dSatang ?? 0, locale)} />
        <Stat
          label={t('detail.staffCount')}
          value={staff.length}
          note={invited ? t('detail.invitedCount', { count: invited }) : undefined}
        />
        <Stat
          label={t('detail.published')}
          value={c.published ? t('detail.publishedYes') : t('detail.publishedNo')}
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="flex flex-col gap-3 p-4">
          <h3 className="text-base font-bold">{t('detail.info')}</h3>
          <dl className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
            <Row label={t('detail.owner')}>
              {owner ? `${owner.fullName ?? ''} · ${owner.email ?? ''}` : t('detail.empty')}
            </Row>
            <Row label={t('detail.phone')}>{c.phone || t('detail.empty')}</Row>
            <Row label={t('detail.defaultLocale')}>
              {c.defaultLocale ? t(`locale.${c.defaultLocale}`) : t('detail.empty')}
            </Row>
            <Row label={t('detail.taxId')}>{c.taxId || t('detail.empty')}</Row>
            <Row label={t('detail.address')}>{c.address || t('detail.empty')}</Row>
            <Row label={t('detail.onboardedAt')}>{date(c.onboardingCompletedAt)}</Row>
            {suspended ? (
              <Row label={t('detail.suspendedReason')}>{c.suspendedReason || t('detail.empty')}</Row>
            ) : null}
          </dl>
          <p className="text-xs text-muted-foreground">{t('detail.summaryNote')}</p>
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <Card className="overflow-hidden p-0">
            <h3 className="px-4 pt-4 text-base font-bold">{t('detail.staff')}</h3>
            <Table className="min-w-[480px]">
              <TableHeader>
                <TableRow>
                  <TableHead>{t('users.fullName')}</TableHead>
                  <TableHead>{t('users.email')}</TableHead>
                  <TableHead>{t('users.status')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.fullName}</TableCell>
                    <TableCell className="break-all">{s.email}</TableCell>
                    <TableCell>
                      <UserStatusBadge status={s.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="flex items-center px-4 pt-4">
              <h3 className="flex-1 text-base font-bold">{t('detail.audit')}</h3>
              <Link
                to={`/console/audit?companyId=${id}`}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-readable hover:underline"
              >
                {t('detail.viewAllAudit')}
              </Link>
            </div>
            {audit.data?.items?.length ? (
              <ul className="flex flex-col divide-y divide-border px-4 pb-2 text-sm">
                {audit.data.items.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex flex-wrap gap-x-3 py-2">
                    <span className="text-muted-foreground">
                      {a.createdAt ? formatDateTime(a.createdAt, locale, PLATFORM_TZ) : null}
                    </span>
                    <code className="text-xs">{a.action}</code>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-4 text-sm text-muted-foreground">{t('detail.noAudit')}</p>
            )}
          </Card>
        </div>
      </div>

      <SuspendDialog
        open={dialog === 'suspend'}
        name={c.name ?? ''}
        pending={suspend.isPending}
        onOpenChange={(open) => setDialog(open ? 'suspend' : null)}
        onConfirm={(reason) => suspend.mutate(reason)}
      />
      <Dialog open={dialog === 'reset'} onOpenChange={(open) => setDialog(open ? 'reset' : null)}>
        <DialogContent>
          <DialogTitle>{t('reset.title')}</DialogTitle>
          <DialogDescription>{t('reset.body', { email: owner?.email ?? '' })}</DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDialog(null)}>
              {t('cancel')}
            </Button>
            <Button disabled={reset.isPending} onClick={() => reset.mutate()}>
              {t('reset.confirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
