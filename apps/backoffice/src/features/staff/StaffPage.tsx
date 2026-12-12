import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper, FlexRender, tableFeatures, useTable } from '@tanstack/react-table';
import { formatDate } from '@vendora/i18n';
import {
  Badge,
  Button,
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@vendora/ui';
import { UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../lib/auth-store';
import { currentLocale } from '../../lib/i18n';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { Pending } from '../settings/SettingsLayout';
import { listStaff, type Staff } from './api';
import { InviteStaffDialog } from './InviteStaffDialog';
import { staffKey, StaffRowActions } from './StaffRowActions';

// Iteration 1 shops are Thai; per-shop timezone arrives with the profile timezone field.
const SHOP_TZ = 'Asia/Bangkok';
const features = tableFeatures({});
const column = createColumnHelper<typeof features, Staff>();
const STATUS_TONE = { ACTIVE: 'success', INVITED: 'warning', DISABLED: 'neutral' } as const;

function StatusBadge({ status }: { status?: string }) {
  const { t } = useTranslation('staff');
  const tone = STATUS_TONE[(status ?? 'ACTIVE') as keyof typeof STATUS_TONE] ?? 'neutral';
  return <Badge tone={tone}>{t(`status.${status ?? 'ACTIVE'}`)}</Badge>;
}

export function StaffPage() {
  const { t } = useTranslation('staff');
  const queryClient = useQueryClient();
  const myId = useAuth((s) => s.me?.user?.id);
  const wide = useMediaQuery('(min-width: 640px)');
  const [inviting, setInviting] = useState(false);
  const staff = useQuery({ queryKey: staffKey, queryFn: listStaff });
  const { data } = staff;
  const locale = currentLocale();
  const lastLogin = (s: Staff) => (s.lastLoginAt ? formatDate(s.lastLoginAt, locale, SHOP_TZ) : t('never'));

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('fullName', {
          header: () => t('fields.fullName'),
          cell: (c) => <span className="font-medium">{c.getValue()}</span>,
        }),
        column.accessor('email', { header: () => t('fields.email') }),
        column.accessor('role', {
          header: () => t('fields.role'),
          cell: (c) => t(`role.${c.getValue() ?? 'EMPLOYEE'}`),
        }),
        column.accessor('status', {
          header: () => t('fields.status'),
          cell: (c) => <StatusBadge status={c.getValue()} />,
        }),
        column.accessor('lastLoginAt', {
          header: () => t('fields.lastLogin'),
          cell: (c) => lastLogin(c.row.original),
        }),
        column.display({
          id: 'actions',
          header: () => <span className="sr-only">{t('fields.actions')}</span>,
          cell: (c) => (c.row.original.id === myId ? null : <StaffRowActions staff={c.row.original} />),
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- labels follow the locale
    [t, myId, locale],
  );
  const table = useTable({ features, columns, data: data ?? [] });

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{t('description')}</p>
        <Button onClick={() => setInviting(true)}>
          <UserPlus aria-hidden className="size-4" />
          {t('invite.open')}
        </Button>
      </div>

      {!data ? (
        <Pending query={staff} />
      ) : wide ? (
        <Card className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => (
                    <TableHead key={header.id}>
                      <FlexRender header={header} />
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <ul aria-label={t('listLabel')} className="flex flex-col gap-3">
          {data.map((s) => (
            <li key={s.id}>
              <Card className="flex flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.fullName}</p>
                    <p className="truncate text-sm text-muted-foreground">{s.email}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-sm">
                  {t(`role.${s.role ?? 'EMPLOYEE'}`)} · {t('fields.lastLogin')}: {lastLogin(s)}
                </p>
                {s.id === myId ? null : <StaffRowActions staff={s} />}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <InviteStaffDialog
        open={inviting}
        onOpenChange={setInviting}
        onInvited={() => void queryClient.invalidateQueries({ queryKey: staffKey })}
      />
    </div>
  );
}
