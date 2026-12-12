import { validation } from '@vendora/api-client';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Form,
  FormField,
  useZodForm,
  Input,
} from '@vendora/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { fieldText, useMsg } from '../../lib/messages';

type Form = z.output<typeof validation.suspendCompanySchema>;

/** A reason is required (backend SuspendRequest, max 300); it goes to the audit log. */
export function SuspendDialog({
  open,
  name,
  pending,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  name: string;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
}) {
  const { t } = useTranslation('console');
  const m = useMsg();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useZodForm(validation.suspendCompanySchema, {
    defaultValues: { reason: '' },
  });
  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('suspend.title', { name })}</DialogTitle>
        <DialogDescription>{t('suspend.body')}</DialogDescription>
        <Form
          requiredNote={t('common:requiredNote')}
          onSubmit={handleSubmit((v) => onConfirm(v.reason))}
          className="mt-4 flex flex-col gap-4"
        >
          <FormField
            required
            label={t('suspend.reason')}
            hint={t('suspend.reasonHint')}
            error={fieldText(m, errors.reason?.message)}
          >
            <Input maxLength={300} autoComplete="off" {...register('reason')} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {t('suspend.confirm')}
            </Button>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
