'use client';

import { ApiError, takeUrlToken, validation } from '@vendora/api-client';
import { Button, buttonVariants } from '@vendora/ui/button';
import { Form, useZodForm } from '@vendora/ui/form';
import { FormField } from '@vendora/ui/form-field';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { z } from 'zod';
import { customerSession } from '../../lib/customer-session';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { PasswordInput } from '../PasswordInput';
import { PasswordRules } from '../PasswordRules';
import { AuthCard, FormAlert } from './AuthCard';

type FormInput = z.input<typeof validation.resetPasswordFormSchema>;

/**
 * Next keeps its own copy of the URL and wraps replaceState to keep it in step, but only after this
 * component's first effect. Cleaning the URL a tick later, with a null state, lets Next drop the token
 * too; otherwise the next refresh would put it back in the address bar.
 */
const dropTokenFromUrl = (url: string) => {
  setTimeout(() => history.replaceState(null, '', url));
};

export function CustomerResetForm({ slug }: { slug: string }) {
  const t = useTranslations('shop');
  const tc = useTranslations('common');
  const msg = useMsg();
  // null until the browser has read the link: the server must not render the token or call it invalid.
  const [token, setToken] = useState<string | null>(null);
  const [result, setResult] = useState<'done' | 'expired' | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    showErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.resetPasswordFormSchema, {
    defaultValues: { newPassword: '' },
  });

  useEffect(() => {
    const taken = takeUrlToken(location.href, dropTokenFromUrl);
    setToken((current) => current || (taken && taken.length <= 200 ? taken : ''));
  }, []);

  async function onSubmit({ newPassword }: FormInput) {
    if (!token) return;
    setFailure(null);
    try {
      await customerSession(slug).resetPassword(token, newPassword);
      setResult('done');
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === 'ER-001-007') return setResult('expired');
      if (error instanceof ApiError && error.errorCode === 'ER-001-008') {
        return void showErrors({ newPassword: error.displayMessage });
      }
      setFailure(errorText(error, tc('failed')));
    }
  }

  const view = token === '' ? 'expired' : result;
  return (
    <AuthCard slug={slug}>
      <h1 className="text-xl font-bold">{t('reset.title')}</h1>
      {view ? (
        <>
          <p role="status" className="text-sm">
            {msg(view === 'done' ? 'success.password.reset' : 'error.ACTION_TOKEN_INVALID')}
          </p>
          <Link href={`/s/${slug}/login`} prefetch={false} className={buttonVariants({})}>
            {view === 'done' ? t('auth.login') : t('reset.requestNew')}
          </Link>
        </>
      ) : (
        <Form
          requiredNote={tc('requiredNote')}
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          {failure ? <FormAlert>{failure}</FormAlert> : null}
          <FormField
            required
            label={t('reset.newPassword')}
            details={<PasswordRules value={watch('newPassword')} />}
            error={fieldText(msg, errors.newPassword?.message)}
          >
            <PasswordInput autoComplete="new-password" {...register('newPassword')} />
          </FormField>
          <Button type="submit" disabled={isSubmitting || !token} className="min-h-12 text-base">
            {t('reset.submit')}
          </Button>
        </Form>
      )}
    </AuthCard>
  );
}
