import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, toast } from '@vendora/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorText, msg } from '../../lib/messages';
import { patchStaff, resendInvite, type PatchStaff, type Staff } from './api';

export const staffKey = ['staff'] as const;

/** Role, enable/disable and resend; LAST_ADMIN and other refusals come back as the server's message. */
export function StaffRowActions({ staff }: { staff: Staff }) {
  const { t } = useTranslation('staff');
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const id = staff.id ?? 0;
  const name = staff.fullName || staff.email || '';

  const patch = useMutation({
    mutationFn: (body: PatchStaff) => patchStaff(id, body),
    onSuccess: async () => {
      toast.success(msg('success.staff.updated'));
      await queryClient.invalidateQueries({ queryKey: staffKey });
    },
    onError: (error) => toast.error(errorText(error, t('failed'))),
    onSettled: () => setConfirming(false),
  });
  const resend = useMutation({
    mutationFn: () => resendInvite(id),
    onSuccess: () => toast.success(msg('success.email.sent')),
    onError: (error) => toast.error(errorText(error, t('failed'))),
  });

  const disabled = staff.status === 'DISABLED';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={t('actions.roleOf', { name })}
        value={staff.role}
        disabled={patch.isPending}
        onChange={(e) => patch.mutate({ role: e.target.value })}
        className="min-h-11 rounded-lg border border-border bg-surface px-2 text-sm"
      >
        <option value="EMPLOYEE">{t('role.EMPLOYEE')}</option>
        <option value="ADMIN_COMPANY">{t('role.ADMIN_COMPANY')}</option>
      </select>
      {staff.status === 'INVITED' ? (
        <Button size="sm" variant="secondary" disabled={resend.isPending} onClick={() => resend.mutate()}>
          {t('actions.resend')}
        </Button>
      ) : null}
      {disabled ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={patch.isPending}
          onClick={() => patch.mutate({ status: 'ACTIVE' })}
        >
          {t('actions.enable')}
        </Button>
      ) : (
        <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>
          {t('actions.disable')}
        </Button>
      )}
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogTitle>{t('disable.title', { name })}</DialogTitle>
          <DialogDescription>{t('disable.body')}</DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              {t('cancel')}
            </Button>
            <Button
              variant="danger"
              disabled={patch.isPending}
              onClick={() => patch.mutate({ status: 'DISABLED' })}
            >
              {t('disable.confirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
