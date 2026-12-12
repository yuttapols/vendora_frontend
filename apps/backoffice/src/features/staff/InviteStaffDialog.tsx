import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, validation } from '@vendora/api-client';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  FormField,
  Input,
  popup,
  toast,
} from '@vendora/ui';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { errorText, fieldText, msg, useMsg } from '../../lib/messages';
import { inviteStaff } from './api';

type InviteInput = z.input<typeof validation.inviteStaffSchema>;
type InviteForm = z.output<typeof validation.inviteStaffSchema>;
const FIELD_ERRORS: Record<string, keyof InviteForm> = { 'ER-001-010': 'email', 'ER-001-011': 'email' };

export function InviteStaffDialog({
  open,
  onOpenChange,
  onInvited,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvited: () => void;
}) {
  const { t } = useTranslation('staff');
  const m = useMsg();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteInput, unknown, InviteForm>({
    resolver: zodResolver(validation.inviteStaffSchema),
    defaultValues: { email: '', fullName: '', role: 'EMPLOYEE' },
  });

  async function onSubmit(values: InviteForm) {
    try {
      await inviteStaff(values);
      toast.success(msg('success.staff.invited'));
      reset();
      onInvited();
      onOpenChange(false);
    } catch (error) {
      const field = error instanceof ApiError ? FIELD_ERRORS[error.errorCode] : undefined;
      if (field && error instanceof ApiError) return setError(field, { message: error.displayMessage });
      const fields = error instanceof ApiError ? error.fieldErrors() : {};
      for (const [name, message] of Object.entries(fields)) {
        if (name === 'email' || name === 'fullName' || name === 'role') setError(name, { message });
      }
      if (Object.keys(fields).length === 0) void popup.error(errorText(error, t('failed')));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('invite.title')}</DialogTitle>
        <DialogDescription>{t('invite.description')}</DialogDescription>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4">
          <FormField label={t('fields.fullName')} error={fieldText(m, errors.fullName?.message)}>
            <Input maxLength={120} autoComplete="off" {...register('fullName')} />
          </FormField>
          <FormField label={t('fields.email')} error={fieldText(m, errors.email?.message)}>
            <Input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              {...register('email')}
            />
          </FormField>
          <FormField
            label={t('fields.role')}
            hint={t('invite.roleHint')}
            error={fieldText(m, errors.role?.message)}
          >
            <select
              {...register('role')}
              className="min-h-11 w-full rounded-control border border-field bg-surface px-3 text-base"
            >
              <option value="EMPLOYEE">{t('role.EMPLOYEE')}</option>
              <option value="ADMIN_COMPANY">{t('role.ADMIN_COMPANY')}</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {t('invite.submit')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
