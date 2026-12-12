import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError } from '@vendora/api-client';
import { Button, FormField, Input } from '@vendora/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import type { z } from 'zod';
import { Splash } from '../../app/Splash';
import { authStore, useAuth } from '../../lib/auth-store';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { AuthLayout, FormAlert } from './AuthLayout';
import { landingPath } from './landing';
import { PasswordInput } from './PasswordInput';
import { loginFormSchema } from './schema';
import { useRetryAfter } from './useRetryAfter';

type LoginInput = z.input<typeof loginFormSchema>;
type LoginForm = z.output<typeof loginFormSchema>;

export function LoginPage() {
  const { t } = useTranslation('auth');
  const msg = useMsg();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const status = useAuth((s) => s.status);
  const login = useAuth((s) => s.login);
  const [formError, setFormError] = useState<string | null>(null);
  const [waitSeconds, startWait] = useRetryAfter();
  const [leaving, setLeaving] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput, unknown, LoginForm>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  if (status === 'booting') return <Splash brand />;
  if (status === 'authenticated' && !isSubmitting && !leaving) return <Navigate to="/" replace />;

  async function onSubmit(values: LoginForm) {
    setFormError(null);
    try {
      await login(values.email, values.password);
      setLeaving(true);
      navigate(await landingPath(authStore.getState().me, params.get('next')), { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === 'ER-000-007') {
        startWait(error.retryAfter ?? 60);
      }
      const fields = error instanceof ApiError ? error.fieldErrors() : {};
      for (const [name, message] of Object.entries(fields)) {
        if (name === 'email' || name === 'password') setError(name, { message });
      }
      if (Object.keys(fields).length === 0) setFormError(errorText(error, t('networkError')));
    }
  }

  const fieldError = (value?: string) => fieldText(msg, value);

  return (
    <AuthLayout title={t('login.title')} subtitle={t('login.subtitle')}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <FormField label={t('fields.email')} error={fieldError(errors.email?.message)}>
          <Input
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            {...register('email')}
          />
        </FormField>
        <FormField label={t('fields.password')} error={fieldError(errors.password?.message)}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </FormField>
        <div className="-mt-1 text-right">
          <Link
            to="/forgot-password"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary-readable hover:underline"
          >
            {t('login.forgot')}
          </Link>
        </div>
        <Button type="submit" disabled={isSubmitting || waitSeconds > 0} className="w-full">
          {waitSeconds > 0 ? t('login.retryIn', { seconds: waitSeconds }) : t('login.submit')}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {t('login.noShop')} {/* storefront app, same origin */}
          <a
            href="/signup"
            className="inline-flex min-h-11 items-center font-medium text-primary-readable hover:underline"
          >
            {t('login.signup')}
          </a>
        </p>
      </form>
    </AuthLayout>
  );
}
