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
import { AuthCard, FormAlert } from './AuthCard';

type FormInput = z.input<typeof validation.forgotPasswordSchema>;

/** The answer is the same whether or not the email belongs to a member (no account probing). */
export function CustomerForgotForm({ slug, onBack }: { slug: string; onBack: () => void }) {
  const t = useTranslations('shop.forgot');
  const tc = useTranslations('common');
  const msg = useMsg();
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormInput>({
    resolver: zodResolver(validation.forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit({ email }: FormInput) {
    setFailure(null);
    try {
      await customerSession(slug).forgotPassword(email);
      setSent(true);
    } catch (error) {
      setFailure(errorText(error, tc('failed')));
    }
  }

  return (
    <AuthCard slug={slug}>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('body')}</p>
      </div>
      {sent ? (
        <p role="status" className="rounded-lg bg-success/10 p-3 text-sm">
          {msg('success.email.sent')}
        </p>
      ) : (
        <form noValidate method="post" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {failure ? <FormAlert>{failure}</FormAlert> : null}
          <FormField label={t('email')} error={fieldText(msg, errors.email?.message)}>
            <Input
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              {...register('email')}
            />
          </FormField>
          <Button type="submit" disabled={isSubmitting} className="min-h-12 text-base">
            {t('submit')}
          </Button>
        </form>
      )}
      <Button variant="ghost" onClick={onBack}>
        {t('back')}
      </Button>
    </AuthCard>
  );
}
