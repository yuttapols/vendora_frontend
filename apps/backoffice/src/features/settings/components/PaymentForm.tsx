import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, FormField, Input, Switch } from '@vendora/ui';
import type { ReactNode } from 'react';
import { Controller, useForm, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../../../lib/i18n';
import { fieldText, useMsg } from '../../../lib/messages';
import { THAI_BANKS } from '../banks';
import {
  paymentFormSchema,
  type PaymentFormInput,
  type PaymentFormOutput,
  type PaymentSettings,
} from '../schema';

const digitsOnly = (v: unknown) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : v);

function toForm(p: PaymentSettings): PaymentFormInput {
  return {
    cashEnabled: p.cashEnabled,
    promptpayEnabled: p.promptpayEnabled,
    promptpayId: p.promptpayId ?? '',
    promptpayAccountName: p.promptpayAccountName ?? '',
    bankTransferEnabled: p.bankTransferEnabled,
    bankCode: p.bankCode ?? '',
    bankName: p.bankName ?? '',
    bankAccountName: p.bankAccountName ?? '',
    bankAccountNo: p.bankAccountNo ?? '',
    slipUploadEnabled: p.slipUploadEnabled,
  };
}

/** BR-C7: each enabled method needs its details; empty optional fields are sent as null. */
export function PaymentForm({
  initial,
  onSave,
  submitLabel,
  extraActions,
}: {
  initial: PaymentSettings;
  onSave: (value: PaymentFormOutput) => Promise<void> | void;
  submitLabel?: string;
  extraActions?: ReactNode;
}) {
  const { t } = useTranslation('settings');
  const msg = useMsg();
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PaymentFormInput, unknown, PaymentFormOutput>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: toForm(initial),
  });
  const promptpay = watch('promptpayEnabled');
  const bank = watch('bankTransferEnabled');
  const locale = currentLocale();

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSave(v);
        } catch {
          // the caller shows the error toast
        }
      })}
      className="flex flex-col gap-4"
    >
      <MethodCard
        control={control}
        name="cashEnabled"
        title={t('payment.cash')}
        hint={t('payment.cashHint')}
      />

      <MethodCard
        control={control}
        name="promptpayEnabled"
        title={t('payment.promptpay')}
        hint={t('payment.promptpayHint')}
      >
        {promptpay ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t('payment.promptpayId')}
              hint={t('payment.promptpayIdHint')}
              error={fieldText(msg, errors.promptpayId?.message)}
            >
              <Input
                inputMode="numeric"
                autoComplete="off"
                maxLength={17}
                {...register('promptpayId', { setValueAs: digitsOnly })}
              />
            </FormField>
            <FormField
              label={t('payment.promptpayAccountName')}
              error={fieldText(msg, errors.promptpayAccountName?.message)}
            >
              <Input maxLength={120} {...register('promptpayAccountName')} />
            </FormField>
          </div>
        ) : null}
      </MethodCard>

      <MethodCard
        control={control}
        name="bankTransferEnabled"
        title={t('payment.bank')}
        hint={t('payment.bankHint')}
      >
        {bank ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t('payment.bankName')}
              error={fieldText(msg, errors.bankName?.message)}
              className="sm:col-span-2"
            >
              <select
                {...register('bankCode', {
                  onChange: (e: { target: { value: string } }) => {
                    const found = THAI_BANKS.find((b) => b.code === e.target.value);
                    setValue('bankName', found ? found[locale] : '', { shouldValidate: false });
                  },
                })}
                className="min-h-11 w-full rounded-control border border-field bg-surface px-3 text-base text-foreground aria-invalid:border-danger"
              >
                <option value="">{t('payment.chooseBank')}</option>
                {THAI_BANKS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b[locale]}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              label={t('payment.bankAccountName')}
              error={fieldText(msg, errors.bankAccountName?.message)}
            >
              <Input maxLength={120} autoComplete="off" {...register('bankAccountName')} />
            </FormField>
            <FormField
              label={t('payment.bankAccountNo')}
              error={fieldText(msg, errors.bankAccountNo?.message)}
            >
              <Input
                inputMode="numeric"
                autoComplete="off"
                maxLength={19}
                {...register('bankAccountNo', { setValueAs: digitsOnly })}
              />
            </FormField>
          </div>
        ) : null}
      </MethodCard>

      {promptpay || bank ? (
        <MethodCard
          control={control}
          name="slipUploadEnabled"
          title={t('payment.slip')}
          hint={t('payment.slipHint')}
        />
      ) : null}

      <div className="flex flex-wrap justify-end gap-2">
        {extraActions}
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel ?? t('save')}
        </Button>
      </div>
    </form>
  );
}

type SwitchName = 'cashEnabled' | 'promptpayEnabled' | 'bankTransferEnabled' | 'slipUploadEnabled';

function MethodCard({
  control,
  name,
  title,
  hint,
  children,
}: {
  control: Control<PaymentFormInput, unknown, PaymentFormOutput>;
  name: SwitchName;
  title: string;
  hint: string;
  children?: ReactNode;
}) {
  return (
    <Card className="h-auto gap-4 p-4 md:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <Switch aria-label={title} checked={field.value} onCheckedChange={field.onChange} />
          )}
        />
      </div>
      {children}
    </Card>
  );
}
