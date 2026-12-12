import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDate } from '@vendora/i18n';
import { Badge, Button, Identity, StatusPill } from '@vendora/ui';
import { DataTableCard } from '@vendora/ui/data-table-card';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../lib/auth-store';
import { currentLocale } from '../../lib/i18n';
import { PageHeader } from '../../layouts/PageHeader';
import { Pending } from '../settings/SettingsLayout';
import { listStaff } from './api';
import { InviteStaffDialog } from './InviteStaffDialog';
import { staffKey, StaffRole, StaffRowActions } from './StaffRowActions';

// Iteration 1 shops are Thai; per-shop timezone arrives with the profile timezone field.
const SHOP_TZ = 'Asia/Bangkok';
const STATUS_TONE = { ACTIVE: 'success', INVITED: 'warning', DISABLED: 'neutral' } as const;

function StatusBadge({ status }: { status?: string }) {
  const { t } = useTranslation('staff');
  const tone = STATUS_TONE[(status ?? 'ACTIVE') as keyof typeof STATUS_TONE] ?? 'neutral';
  return <StatusPill tone={tone}>{t(`status.${status ?? 'ACTIVE'}`)}</StatusPill>;
}

export function StaffPage() {
  const { t } = useTranslation('staff');
  const queryClient = useQueryClient();
  const myId = useAuth((s) => s.me?.user?.id);
  const [inviting, setInviting] = useState(false);
  const staff = useQuery({ queryKey: staffKey, queryFn: listStaff });
  const { data } = staff;
  const locale = currentLocale();

  return (
    <>
      <PageHeader
        actions={
          <Button onClick={() => setInviting(true)}>
            <UserPlus aria-hidden className="size-4" />
            {t('invite.open')}
          </Button>
        }
      />

      {data ? (
        <DataTableCard
          className="h-auto"
          title={t('listLabel')}
          subtitle={t('total', { count: data.length })}
          rows={data}
          rowKey={(s) => s.id ?? 0}
          columns={[
            {
              key: 'fullName',
              header: t('fields.fullName'),
              mobile: 'title',
              cell: (s) => <Identity name={s.fullName || s.email || ''} note={s.email} />,
            },
            {
              key: 'role',
              header: t('fields.role'),
              cell: (s) => (s.id === myId ? t(`role.${s.role ?? 'EMPLOYEE'}`) : <StaffRole staff={s} />),
            },
            {
              key: 'status',
              header: t('fields.status'),
              mobile: 'aside',
              cell: (s) => <StatusBadge status={s.status} />,
            },
            {
              key: 'lastLogin',
              header: t('fields.lastLogin'),
              cell: (s) => (s.lastLoginAt ? formatDate(s.lastLoginAt, locale, SHOP_TZ) : t('never')),
            },
            {
              key: 'actions',
              header: <span className="lg:sr-only">{t('fields.actions')}</span>,
              align: 'right',
              cell: (s) => (s.id === myId ? <Badge>{t('you')}</Badge> : <StaffRowActions staff={s} />),
            },
          ]}
        />
      ) : (
        <Pending query={staff} />
      )}

      <InviteStaffDialog
        open={inviting}
        onOpenChange={setInviting}
        onInvited={() => void queryClient.invalidateQueries({ queryKey: staffKey })}
      />
    </>
  );
}
