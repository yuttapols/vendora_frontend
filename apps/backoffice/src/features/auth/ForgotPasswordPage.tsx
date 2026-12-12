import { zodResolver } from '@hookform/resolvers/zod';
import { Button, FormField, Input } from '@vendora/ui';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { z } from 'zod';
import { isRefused } from '../../lib/api';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { forgotPassword } from './api';
import { AuthLayout, FormAlert } from './AuthLayout';
import { forgotFormSchema } from './schema';

type ForgotInput = z.input<typeof forgotFormSchema>;
type ForgotForm = z.output<typeof forgotFormSchema>;

/**
 * Any answer from the server gets the same confirmation, so the page never reveals whether an email has an
 * account. Offline, rate limited or server down is shown: nothing was sent, whoever asked.
 */
export function ForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const msg = useMsg();
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotInput, unknown, ForgotForm>({
    resolver: zodResolver(forgotFormSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotForm) {
    setFailure(null);
    try {
      await forgotPassword(values.email);
    } catch (error) {
      if (!isRefused(error)) return setFailure(errorText(error, t('networkError')));
    }
    setSent(true);
  }

  if (sent) {
    return (
      <AuthLayout title={t('forgot.title')}>
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-success-soft text-success">
            <MailCheck aria-hidden className="size-6" />
          </span>
          <p data-testid="forgot-confirmation" role="status" className="text-sm text-foreground">
            {t('forgot.sent')}
          </p>
          <Button asChild variant="secondary" className="w-full">
            <Link to="/login">{t('backToLogin')}</Link>
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t('forgot.title')} subtitle={t('forgot.subtitle')}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {failure ? <FormAlert>{failure}</FormAlert> : null}
        <FormField label={t('fields.email')} error={fieldText(msg, errors.email?.message)}>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            {...register('email')}
          />
        </FormField>
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {t('forgot.submit')}
        </Button>
        <Link
          to="/login"
          className="flex min-h-11 items-center justify-center text-sm font-medium text-primary-readable hover:underline"
        >
          {t('backToLogin')}
        </Link>
      </form>
    </AuthLayout>
  );
}
