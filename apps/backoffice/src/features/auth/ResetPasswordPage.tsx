import { ApiError } from '@vendora/api-client';
import { Button, Form, FormField, useZodForm } from '@vendora/ui';
import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { z } from 'zod';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { resetPassword } from './api';
import { AuthLayout, FormAlert } from './AuthLayout';
import { LinkExpired } from './LinkExpired';
import { PasswordInput } from './PasswordInput';
import { PasswordRules } from './PasswordRules';
import { resetPasswordFormSchema } from './schema';
import { useUrlToken } from './useUrlToken';

type ResetForm = z.input<typeof resetPasswordFormSchema>;

/** reset-password returns no session (backend), so success sends the user to log in. */
export function ResetPasswordPage() {
  const { t } = useTranslation('auth');
  const msg = useMsg();
  const token = useUrlToken();
  const [state, setState] = useState<'form' | 'done' | 'expired'>(token ? 'form' : 'expired');
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    showErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useZodForm(resetPasswordFormSchema, {
    defaultValues: { newPassword: '' },
  });

  async function onSubmit(values: ResetForm) {
    if (!token) return;
    setFormError(null);
    try {
      await resetPassword(token, values.newPassword);
      setState('done');
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === 'ER-001-007') return setState('expired');
      if (error instanceof ApiError && error.errorCode === 'ER-001-008') {
        return void showErrors({ newPassword: error.displayMessage });
      }
      setFormError(errorText(error, t('networkError')));
    }
  }

  return (
    <AuthLayout title={t('reset.title')} subtitle={state === 'form' ? t('reset.subtitle') : undefined}>
      {state === 'expired' ? (
        <LinkExpired
          action={
            <Button asChild className="w-full">
              <Link to="/forgot-password">{t('reset.requestNew')}</Link>
            </Button>
          }
        />
      ) : state === 'done' ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-success-soft text-success">
            <CircleCheck aria-hidden className="size-6" />
          </span>
          <p role="status" className="text-sm">
            {msg('success.password.reset')}
          </p>
          <Button asChild className="w-full">
            <Link to="/login">{t('login.submit')}</Link>
          </Button>
        </div>
      ) : (
        <Form
          requiredNote={t('common:requiredNote')}
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <FormField
            required
            label={t('fields.newPassword')}
            details={<PasswordRules value={watch('newPassword')} />}
            error={fieldText(msg, errors.newPassword?.message)}
          >
            <PasswordInput autoComplete="new-password" {...register('newPassword')} />
          </FormField>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {t('reset.submit')}
          </Button>
        </Form>
      )}
    </AuthLayout>
  );
}
