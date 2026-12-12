'use client';

import { ApiError, validation } from '@vendora/api-client';
import { Button } from '@vendora/ui/button';
import { Form, only, useZodForm } from '@vendora/ui/form';
import { FormField } from '@vendora/ui/form-field';
import { Input } from '@vendora/ui/input';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { z } from 'zod';
import { customerSession } from '../../lib/customer-session';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { PasswordInput } from '../PasswordInput';
import { PasswordRules } from '../PasswordRules';
import { FormAlert } from './AuthCard';

type FormInput = z.input<typeof validation.customerRegisterFormSchema>;
type FormOutput = z.output<typeof validation.customerRegisterFormSchema>;

/** The kind of error that offers to log in instead. */
const TAKEN = 'taken';
const FIELD_ERRORS: Record<string, keyof FormInput> = {
  'ER-001-008': 'password',
};

export function CustomerRegisterForm({
  slug,
  onDone,
  onLogin,
  onForgot,
}: {
  slug: string;
  onDone: () => void;
  onLogin: (identifier: string) => void;
  onForgot: (identifier: string) => void;
}) {
  const t = useTranslations('shop.auth');
  const tc = useTranslations('common');
  const msg = useMsg();
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    showErrors,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.customerRegisterFormSchema, {
    defaultValues: { displayName: '', identifier: '', password: '' },
  });

  async function onSubmit(values: FormOutput) {
    setFailure(null);
    try {
      await customerSession(slug).register(values);
      onDone();
    } catch (error) {
      if (!(error instanceof ApiError)) return setFailure(tc('failed'));
      if (error.errorCode === 'ER-001-011') {
        return setError('identifier', { type: TAKEN, message: error.displayMessage }, { shouldFocus: true });
      }
      const field = FIELD_ERRORS[error.errorCode];
      // The API names phone and email apart; the form has one box for both.
      const { phone, email, ...rest } = error.fieldErrors();
      const messages = field
        ? { [field]: error.displayMessage }
        : { ...rest, identifier: phone ?? email ?? '' };
      if (!showErrors(messages)) setFailure(errorText(error, tc('failed')));
    }
  }

  return (
    <Form requiredNote={tc('requiredNote')} onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {failure ? <FormAlert>{failure}</FormAlert> : null}
      <FormField required label={t('displayName')} error={fieldText(msg, errors.displayName?.message)}>
        <Input autoComplete="nickname" maxLength={60} {...register('displayName')} />
      </FormField>
      <FormField
        required
        label={t('identifier')}
        error={fieldText(msg, errors.identifier?.message)}
        details={
          errors.identifier?.type === TAKEN ? (
            <div className="flex gap-5">
              <button
                type="button"
                onClick={() => onLogin(getValues('identifier'))}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-readable hover:underline"
              >
                {t('login')}
              </button>
              <button
                type="button"
                onClick={() => onForgot(getValues('identifier'))}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-readable hover:underline"
              >
                {tc('forgotPassword')}
              </button>
            </div>
          ) : null
        }
      >
        <Input
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          {...only.email(register('identifier'), 254)}
        />
      </FormField>
      <FormField
        required
        label={t('password')}
        details={<PasswordRules value={watch('password')} />}
        error={fieldText(msg, errors.password?.message)}
      >
        <PasswordInput autoComplete="new-password" {...register('password')} />
      </FormField>
      <Button type="submit" disabled={isSubmitting} className="min-h-12 text-base">
        {t('register')}
      </Button>
    </Form>
  );
}
