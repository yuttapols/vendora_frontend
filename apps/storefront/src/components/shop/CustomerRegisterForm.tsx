'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, validation } from '@vendora/api-client';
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

type FormInput = z.input<typeof validation.customerRegisterFormSchema>;
type FormOutput = z.output<typeof validation.customerRegisterFormSchema>;

// The API names phone and email apart; the form has one box for both.
const SERVER_FIELDS: Record<string, keyof FormInput> = {
  phone: 'identifier',
  email: 'identifier',
  password: 'password',
  displayName: 'displayName',
};
const FIELD_ERRORS: Record<string, keyof FormInput> = {
  'ER-001-008': 'password',
  'ER-001-011': 'identifier',
};

export function CustomerRegisterForm({ slug, onDone }: { slug: string; onDone: () => void }) {
  const t = useTranslations('shop.auth');
  const tc = useTranslations('common');
  const msg = useMsg();
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(validation.customerRegisterFormSchema),
    defaultValues: { displayName: '', identifier: '', password: '' },
  });

  async function onSubmit(values: FormOutput) {
    setFailure(null);
    try {
      await customerSession(slug).register(values);
      onDone();
    } catch (error) {
      if (!(error instanceof ApiError)) return setFailure(tc('failed'));
      const field = FIELD_ERRORS[error.errorCode];
      if (field) return setError(field, { message: error.displayMessage }, { shouldFocus: true });
      let shown = false;
      for (const [name, message] of Object.entries(error.fieldErrors())) {
        const target = SERVER_FIELDS[name];
        if (!target) continue;
        setError(target, { message });
        shown = true;
      }
      if (!shown) setFailure(errorText(error, tc('failed')));
    }
  }

  return (
    <form noValidate method="post" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {failure ? <FormAlert>{failure}</FormAlert> : null}
      <FormField label={t('displayName')} error={fieldText(msg, errors.displayName?.message)}>
        <Input autoComplete="nickname" maxLength={60} {...register('displayName')} />
      </FormField>
      <FormField label={t('identifier')} error={fieldText(msg, errors.identifier?.message)}>
        <Input
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          {...register('identifier')}
        />
      </FormField>
      <FormField
        label={t('password')}
        hint={tc('passwordHint')}
        error={fieldText(msg, errors.password?.message)}
      >
        <PasswordInput autoComplete="new-password" {...register('password')} />
      </FormField>
      <Button type="submit" disabled={isSubmitting} className="min-h-12 text-base">
        {t('register')}
      </Button>
    </form>
  );
}
