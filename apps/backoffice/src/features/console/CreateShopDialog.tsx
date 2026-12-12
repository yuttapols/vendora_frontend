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
import { createCompany } from './api';
import { selectClass } from './shared';

type Input = z.input<typeof validation.consoleCreateCompanySchema>;
type Form = z.output<typeof validation.consoleCreateCompanySchema>;
const FIELD_ERRORS: Record<string, string> = {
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
    showErrors,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.consoleCreateCompanySchema, {
    open,
    defaultValues: {
      shopName: '',
      slug: '',
      shopType: 'RETAIL_QUEUE',
      locale: 'th',
      ownerFullName: '',
      ownerEmail: '',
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
      if (!showErrors(field ? { [field]: error.displayMessage } : error.fieldErrors()))
        void popup.error(errorText(error, t('failed')));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('create.title')}</DialogTitle>
        <DialogDescription>{t('create.description')}</DialogDescription>
        <Form
          requiredNote={t('common:requiredNote')}
          onSubmit={handleSubmit(onSubmit)}
          className="mt-4 flex flex-col gap-4"
        >
          <FormField required label={t('create.shopName')} error={fieldText(m, errors.shopName?.message)}>
            <Input maxLength={120} autoComplete="off" {...register('shopName')} />
          </FormField>
          <FormField
            required
            label={t('create.slug')}
            hint={t('create.slugHint')}
            error={fieldText(m, errors.slug?.message)}
          >
            <Input
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              {...only.slug(register('slug'), 40)}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField required label={t('create.shopType')} error={fieldText(m, errors.shopType?.message)}>
              <select className={`${selectClass} w-full`} {...register('shopType')}>
                <option value="RETAIL_QUEUE">{t('shopType.RETAIL_QUEUE')}</option>
                <option value="DINE_IN_TABLE">{t('shopType.DINE_IN_TABLE')}</option>
              </select>
            </FormField>
            <FormField required label={t('create.locale')} error={fieldText(m, errors.locale?.message)}>
              <select className={`${selectClass} w-full`} {...register('locale')}>
                <option value="th">{t('locale.th')}</option>
                <option value="en">{t('locale.en')}</option>
              </select>
            </FormField>
          </div>
          <FormField
            required
            label={t('create.ownerFullName')}
            error={fieldText(m, errors.ownerFullName?.message)}
          >
            <Input autoComplete="off" {...only.letters(register('ownerFullName'), 120)} />
          </FormField>
          <FormField required label={t('create.ownerEmail')} error={fieldText(m, errors.ownerEmail?.message)}>
            <Input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              {...only.email(register('ownerEmail'), 254)}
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
        </Form>
      </DialogContent>
    </Dialog>
  );
}
