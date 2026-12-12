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
import { createCompany } from './api';
import { selectClass } from './shared';

type Input = z.input<typeof validation.consoleCreateCompanySchema>;
type Form = z.output<typeof validation.consoleCreateCompanySchema>;
const FIELDS = ['shopName', 'slug', 'shopType', 'locale', 'ownerEmail', 'ownerFullName'] as const;
const FIELD_ERRORS: Record<string, (typeof FIELDS)[number]> = {
  'ER-002-001': 'slug',
  'ER-002-002': 'slug',
  'ER-001-010': 'ownerEmail',
};

export function CreateShopDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (id: number) => void;
}) {
  const { t } = useTranslation('console');
  const m = useMsg();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Input, unknown, Form>({
    resolver: zodResolver(validation.consoleCreateCompanySchema),
    defaultValues: {
      shopName: '',
      slug: '',
      shopType: 'RETAIL_QUEUE',
      locale: 'th',
      ownerEmail: '',
      ownerFullName: '',
    },
  });

  async function onSubmit(values: Form) {
    try {
      const created = await createCompany(values);
      toast.success(msg('success.created'));
      reset();
      onOpenChange(false);
      if (created?.id) onCreated(created.id);
    } catch (error) {
      if (!(error instanceof ApiError)) return void popup.error(t('failed'));
      const field = FIELD_ERRORS[error.errorCode];
      if (field) return setError(field, { message: error.displayMessage });
      const fields = error.fieldErrors();
      for (const [name, message] of Object.entries(fields)) {
        if ((FIELDS as readonly string[]).includes(name))
          setError(name as (typeof FIELDS)[number], { message });
      }
      if (Object.keys(fields).length === 0) void popup.error(errorText(error, t('failed')));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('create.title')}</DialogTitle>
        <DialogDescription>{t('create.description')}</DialogDescription>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4">
          <FormField label={t('create.shopName')} error={fieldText(m, errors.shopName?.message)}>
            <Input maxLength={120} autoComplete="off" {...register('shopName')} />
          </FormField>
          <FormField
            label={t('create.slug')}
            hint={t('create.slugHint')}
            error={fieldText(m, errors.slug?.message)}
          >
            <Input
              maxLength={40}
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              {...register('slug', { setValueAs: (v: string) => v.trim().toLowerCase() })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('create.shopType')} error={fieldText(m, errors.shopType?.message)}>
              <select className={`${selectClass} w-full`} {...register('shopType')}>
                <option value="RETAIL_QUEUE">{t('shopType.RETAIL_QUEUE')}</option>
                <option value="DINE_IN_TABLE">{t('shopType.DINE_IN_TABLE')}</option>
              </select>
            </FormField>
            <FormField label={t('create.locale')} error={fieldText(m, errors.locale?.message)}>
              <select className={`${selectClass} w-full`} {...register('locale')}>
                <option value="th">{t('locale.th')}</option>
                <option value="en">{t('locale.en')}</option>
              </select>
            </FormField>
          </div>
          <FormField label={t('create.ownerFullName')} error={fieldText(m, errors.ownerFullName?.message)}>
            <Input maxLength={120} autoComplete="off" {...register('ownerFullName')} />
          </FormField>
          <FormField label={t('create.ownerEmail')} error={fieldText(m, errors.ownerEmail?.message)}>
            <Input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              {...register('ownerEmail')}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {t('create.submit')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
