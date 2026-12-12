import { ApiError } from '@vendora/api-client';
import { Button, Form, FormField, only, useZodForm, Input } from '@vendora/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { z } from 'zod';
import { authStore } from '../../lib/auth-store';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { acceptInvite } from './api';
import { AuthLayout, FormAlert } from './AuthLayout';
import { landingPath } from './landing';
import { LinkExpired } from './LinkExpired';
import { PasswordInput } from './PasswordInput';
import { PasswordRules } from './PasswordRules';
import { acceptInviteFormSchema } from './schema';
import { useUrlToken } from './useUrlToken';

type InviteForm = z.output<typeof acceptInviteFormSchema>;

export function AcceptInvitePage() {
  const { t } = useTranslation('auth');
  const msg = useMsg();
  const navigate = useNavigate();
  const token = useUrlToken();
  const [expired, setExpired] = useState(!token);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    showErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useZodForm(acceptInviteFormSchema, {
    defaultValues: { fullName: '', password: '' },
  });

  async function onSubmit(values: InviteForm) {
    if (!token) return;
    setFormError(null);
    try {
      await authStore.getState().adoptSession(await acceptInvite(token, values.fullName, values.password));
      navigate(await landingPath(authStore.getState().me), { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === 'ER-001-007') return setExpired(true);
      if (error instanceof ApiError && error.errorCode === 'ER-001-008') {
        return void showErrors({ password: error.displayMessage });
      }
      const fields = error instanceof ApiError ? error.fieldErrors() : {};
      if (!showErrors(fields)) setFormError(errorText(error, t('networkError')));
    }
  }

  const text = (value?: string) => fieldText(msg, value);

  return (
    <AuthLayout title={t('invite.title')} subtitle={expired ? undefined : t('invite.subtitle')}>
      {expired ? (
        <LinkExpired />
      ) : (
        <Form
          requiredNote={t('common:requiredNote')}
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <FormField required label={t('fields.fullName')} error={text(errors.fullName?.message)}>
            <Input autoComplete="name" {...only.letters(register('fullName'), 120)} />
          </FormField>
          <FormField
            required
            label={t('fields.newPassword')}
            details={<PasswordRules value={watch('password')} />}
            error={text(errors.password?.message)}
          >
            <PasswordInput autoComplete="new-password" {...register('password')} />
          </FormField>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {t('invite.submit')}
          </Button>
        </Form>
      )}
    </AuthLayout>
  );
}
