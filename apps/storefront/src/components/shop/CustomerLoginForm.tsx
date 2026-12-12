'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { validation } from '@vendora/api-client';
import { Button } from '@vendora/ui/button';
import { FormField } from '@vendora/ui/form-field';
import { Input } from '@vendora/ui/input';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { customerSession } from '../../lib/customer-session';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { PasswordInput } from '../PasswordInput';
import { FormAlert } from './AuthCard';

type FormInput = z.input<typeof validation.customerLoginSchema>;
type FormOutput = z.output<typeof validation.customerLoginSchema>;

export function CustomerLoginForm({
  slug,
  onDone,
  onForgot,
}: {
  slug: string;
  onDone: () => void;
  onForgot: () => void;
}) {
  const t = useTranslations('shop.auth');
  const tc = useTranslations('common');
  const msg = useMsg();
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(validation.customerLoginSchema),
    defaultValues: { identifier: '', password: '' },
  });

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
    <form noValidate method="post" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {failure ? <FormAlert>{failure}</FormAlert> : null}
      <FormField label={t('identifier')} error={fieldText(msg, errors.identifier?.message)}>
        <Input
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          {...register('identifier')}
        />
      </FormField>
      <FormField label={t('password')} error={fieldText(msg, errors.password?.message)}>
        <PasswordInput autoComplete="current-password" {...register('password')} />
      </FormField>
      <Button type="submit" disabled={isSubmitting} className="min-h-12 text-base">
        {t('login')}
      </Button>
      <button
        type="button"
        onClick={onForgot}
        className="min-h-11 self-center px-2 text-sm font-semibold text-primary-readable hover:underline"
      >
        {t('forgot')}
      </button>
    </form>
  );
}
