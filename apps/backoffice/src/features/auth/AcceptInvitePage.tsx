import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError } from '@vendora/api-client';
import { Button, FormField, Input } from '@vendora/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { acceptInviteFormSchema } from './schema';
import { useUrlToken } from './useUrlToken';

type InviteInput = z.input<typeof acceptInviteFormSchema>;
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
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteInput, unknown, InviteForm>({
    resolver: zodResolver(acceptInviteFormSchema),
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
        return setError('password', { message: error.displayMessage });
      }
      const fields = error instanceof ApiError ? error.fieldErrors() : {};
      for (const [name, message] of Object.entries(fields)) {
        if (name === 'fullName' || name === 'password') setError(name, { message });
      }
      if (Object.keys(fields).length === 0) setFormError(errorText(error, t('networkError')));
    }
  }

  const text = (value?: string) => fieldText(msg, value);

  return (
    <AuthLayout title={t('invite.title')} subtitle={expired ? undefined : t('invite.subtitle')}>
      {expired ? (
        <LinkExpired />
      ) : (
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <FormField label={t('fields.fullName')} error={text(errors.fullName?.message)}>
            <Input autoComplete="name" maxLength={120} {...register('fullName')} />
          </FormField>
          <FormField
            label={t('fields.newPassword')}
            hint={t('password.hint')}
            error={text(errors.password?.message)}
          >
            <PasswordInput autoComplete="new-password" {...register('password')} />
          </FormField>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {t('invite.submit')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
