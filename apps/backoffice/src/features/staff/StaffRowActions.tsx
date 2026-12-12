import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, NativeSelect, popup, toast } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { errorText, msg } from '../../lib/messages';
import { patchStaff, resendInvite, type PatchStaff, type Staff } from './api';

export const staffKey = ['staff'] as const;

/** LAST_ADMIN and other refusals come back as the server's message. */
function usePatchStaff(id: number) {
  const { t } = useTranslation('staff');
  const queryClient = useQueryClient();
  const mutationKey = ['staff', 'patch', id];
  // The role and the buttons sit in two cells: while one change runs, both wait.
  const busy = useIsMutating({ mutationKey }) > 0;
  const { mutate } = useMutation({
    mutationKey,
    mutationFn: (body: PatchStaff) => patchStaff(id, body),
    onSuccess: async () => {
      toast.success(msg('success.staff.updated'));
      await queryClient.invalidateQueries({ queryKey: staffKey });
    },
    onError: (error) => toast.error(errorText(error, t('failed'))),
  });
  return { mutate, busy };
}

export function StaffRole({ staff }: { staff: Staff }) {
  const { t } = useTranslation('staff');
  const patch = usePatchStaff(staff.id ?? 0);
  return (
    <NativeSelect
      aria-label={t('actions.roleOf', { name: staff.fullName || staff.email || '' })}
      value={staff.role}
      disabled={patch.busy}
      onChange={(e) => patch.mutate({ role: e.target.value })}
    >
      <option value="EMPLOYEE">{t('role.EMPLOYEE')}</option>
      <option value="ADMIN_COMPANY">{t('role.ADMIN_COMPANY')}</option>
    </NativeSelect>
  );
}

/** Enable, disable and resend the invitation. */
export function StaffRowActions({ staff }: { staff: Staff }) {
  const { t } = useTranslation('staff');
  const id = staff.id ?? 0;
  const patch = usePatchStaff(id);
  const resend = useMutation({
    mutationFn: () => resendInvite(id),
    onSuccess: () => toast.success(msg('success.email.sent')),
    onError: (error) => toast.error(errorText(error, t('failed'))),
  });

  async function disable() {
    const sure = await popup.confirm({
      title: t('disable.title', { name: staff.fullName || staff.email || '' }),
      body: t('disable.body'),
      confirmLabel: t('disable.confirm'),
      danger: true,
    });
    if (sure) patch.mutate({ status: 'DISABLED' });
  }

  const disabled = staff.status === 'DISABLED';
  return (
    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
      {staff.status === 'INVITED' ? (
        <Button size="sm" variant="secondary" disabled={resend.isPending} onClick={() => resend.mutate()}>
          {t('actions.resend')}
        </Button>
      ) : null}
      {disabled ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={patch.busy}
          onClick={() => patch.mutate({ status: 'ACTIVE' })}
        >
          {t('actions.enable')}
        </Button>
      ) : (
        <Button
          size="sm"
          variant="secondary"
          className="text-danger"
          disabled={patch.busy}
          onClick={() => void disable()}
        >
          {t('actions.disable')}
        </Button>
      )}
    </div>
  );
}
