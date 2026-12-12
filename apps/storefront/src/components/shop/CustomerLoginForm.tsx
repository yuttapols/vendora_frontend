'use client';

import { takeLogin, validation } from '@vendora/api-client';
import { Button } from '@vendora/ui/button';
import { Form, only, useZodForm } from '@vendora/ui/form';
import { FormField } from '@vendora/ui/form-field';
import { Input } from '@vendora/ui/input';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import type { z } from 'zod';
import { customerSession } from '../../lib/customer-session';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { PasswordInput } from '../PasswordInput';
import { FormAlert } from './AuthCard';

type FormOutput = z.output<typeof validation.customerLoginSchema>;

export function CustomerLoginForm({
  slug,
  onDone,
  onForgot,
}: {
  slug: string;
  onDone: () => void;
  onForgot: (identifier: string) => void;
}) {
  const t = useTranslations('shop.auth');
  const tc = useTranslations('common');
  const msg = useMsg();
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.customerLoginSchema, {
    defaultValues: { identifier: '', password: '' },
  });

  // Typed on the register tab, which found that the account exists already.
  useEffect(() => {
    const identifier = takeLogin(slug);
    if (identifier) setValue('identifier', identifier);
  }, [slug, setValue]);

  async function onSubmit(values: FormOutput) {
    setFailure(null);
    try {
      await customerSession(slug).login(values);
      onDone();
    } catch (error) {
      setFailure(errorText(error, tc('failed')));
    }
  }

  return (
    // method=post: without JavaScript a GET would put the password in the URL.
    <Form requiredNote={tc('requiredNote')} onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {failure ? <FormAlert>{failure}</FormAlert> : null}
      <FormField required label={t('identifier')} error={fieldText(msg, errors.identifier?.message)}>
        <Input
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          {...only.email(register('identifier'), 254)}
        />
      </FormField>
      <FormField required label={t('password')} error={fieldText(msg, errors.password?.message)}>
        <PasswordInput autoComplete="current-password" {...register('password')} />
      </FormField>
      <Button type="submit" disabled={isSubmitting} className="min-h-12 text-base">
        {t('login')}
      </Button>
      <button
        type="button"
        onClick={() => onForgot(getValues('identifier'))}
        className="min-h-11 self-center px-2 text-sm font-semibold text-primary-readable hover:underline"
      >
        {t('forgot')}
      </button>
    </Form>
  );
}
