import { ApiError, validation } from '@vendora/api-client';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Form,
  FormField,
  only,
  useZodForm,
  Input,
  popup,
  toast,
} from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { errorText, fieldText, msg, useMsg } from '../../lib/messages';
import { inviteStaff } from './api';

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
    showErrors,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.inviteStaffSchema, {
    open,
    defaultValues: { fullName: '', email: '', role: 'EMPLOYEE' },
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
      if (field && error instanceof ApiError) return void showErrors({ [field]: error.displayMessage });
      if (!showErrors(error instanceof ApiError ? error.fieldErrors() : {}))
        void popup.error(errorText(error, t('failed')));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('invite.title')}</DialogTitle>
        <DialogDescription>{t('invite.description')}</DialogDescription>
        <Form
          requiredNote={t('common:requiredNote')}
          onSubmit={handleSubmit(onSubmit)}
          className="mt-4 flex flex-col gap-4"
        >
          <FormField required label={t('fields.fullName')} error={fieldText(m, errors.fullName?.message)}>
            <Input autoComplete="off" {...only.letters(register('fullName'), 120)} />
          </FormField>
          <FormField required label={t('fields.email')} error={fieldText(m, errors.email?.message)}>
            <Input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              {...only.email(register('email'), 254)}
            />
          </FormField>
          <FormField
            required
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
        </Form>
      </DialogContent>
    </Dialog>
  );
}
