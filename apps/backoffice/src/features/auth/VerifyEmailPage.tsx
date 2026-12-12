import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError } from '@vendora/api-client';
import { Button, FormField, Input } from '@vendora/ui';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { z } from 'zod';
import { Splash } from '../../app/Splash';
import { isRefused } from '../../lib/api';
import { authStore } from '../../lib/auth-store';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { resendVerification, verifyEmail } from './api';
import { AuthLayout, FormAlert } from './AuthLayout';
import { landingPath } from './landing';
import { LinkExpired } from './LinkExpired';
import { forgotFormSchema } from './schema';
import { useUrlToken } from './useUrlToken';

type State = { kind: 'verifying' } | { kind: 'expired' } | { kind: 'failed'; message: string };

export function VerifyEmailPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const token = useUrlToken();
  const [state, setState] = useState<State>(token ? { kind: 'verifying' } : { kind: 'expired' });
  const started = useRef(false);

  async function run(value: string) {
    setState({ kind: 'verifying' });
    try {
      await authStore.getState().adoptSession(await verifyEmail(value));
      navigate(await landingPath(authStore.getState().me), { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === 'ER-001-007') setState({ kind: 'expired' });
      else setState({ kind: 'failed', message: errorText(error, t('networkError')) });
    }
  }

  useEffect(() => {
    // one-time token: StrictMode's second effect run must not spend it twice
    if (!token || started.current) return;
    started.current = true;
    void run(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per token
  }, [token]);

  if (state.kind === 'verifying') return <Splash brand />;

  return (
    <AuthLayout title={t('verify.title')}>
      {state.kind === 'expired' ? (
        <LinkExpired action={<ResendVerification />} />
      ) : (
        <div className="flex flex-col gap-4">
          <FormAlert>{state.message}</FormAlert>
          {token ? (
            <Button className="w-full" onClick={() => void run(token)}>
              {t('retry')}
            </Button>
          ) : null}
        </div>
      )}
    </AuthLayout>
  );
}

type ResendInput = z.input<typeof forgotFormSchema>;
type ResendForm = z.output<typeof forgotFormSchema>;

function ResendVerification() {
  const { t } = useTranslation('auth');
  const msg = useMsg();
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendInput, unknown, ResendForm>({
    resolver: zodResolver(forgotFormSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ResendForm) {
    setFailure(null);
    try {
      await resendVerification(values.email);
    } catch (error) {
      // a refusal looks like success: the page must not reveal which emails signed up
      if (!isRefused(error)) return setFailure(errorText(error, t('networkError')));
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p role="status" className="text-sm text-foreground">
        {t('verify.resent')}
      </p>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-3 text-left">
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
        {t('verify.resend')}
      </Button>
    </form>
  );
}
