'use client';

import { validation } from '@vendora/api-client';
import { Button } from '@vendora/ui/button';
import { Form, only, useZodForm } from '@vendora/ui/form';
import { FormField } from '@vendora/ui/form-field';
import { Input } from '@vendora/ui/input';
import { Notice } from '@vendora/ui/notice';
import { toast } from '@vendora/ui/toast';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { z } from 'zod';
import { customerSession } from '../../lib/customer-session';
import { errorText, fieldText, useMsg } from '../../lib/messages';
import { AuthCard } from './AuthCard';

type FormInput = z.input<typeof validation.forgotPasswordSchema>;

/** The answer is the same whether or not the email belongs to a member (no account probing). */
export function CustomerForgotForm({
  slug,
  typed = '',
  onBack,
}: {
  slug: string;
  /** What the person had typed as their phone or email. */
  typed?: string;
  onBack: () => void;
}) {
  const t = useTranslations('shop.forgot');
  const tc = useTranslations('common');
  const msg = useMsg();
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useZodForm(validation.forgotPasswordSchema, {
    defaultValues: { email: typed.includes('@') ? typed : '' },
  });

  async function onSubmit({ email }: FormInput) {
    toast.clear();
    try {
      await customerSession(slug).forgotPassword(email);
      setSent(true);
    } catch (error) {
      toast.error(errorText(error, tc('failed')));
    }
  }

  return (
    <AuthCard slug={slug}>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('body')}</p>
        <p className="text-sm text-muted-foreground">{t('phoneOnly')}</p>
      </div>
      {sent ? (
        <Notice tone="success" role="status">
          {msg('success.email.sent')}
        </Notice>
      ) : (
        <Form
          requiredNote={tc('requiredNote')}
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <FormField required label={t('email')} error={fieldText(msg, errors.email?.message)}>
            <Input
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              {...only.email(register('email'), 254)}
            />
          </FormField>
          <Button type="submit" disabled={isSubmitting} className="min-h-12 text-base">
            {t('submit')}
          </Button>
        </Form>
      )}
      <Button variant="ghost" onClick={onBack}>
        {t('back')}
      </Button>
    </AuthCard>
  );
}
