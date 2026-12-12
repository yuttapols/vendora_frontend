'use client';

import { ApiError, rememberLogin, validation } from '@vendora/api-client';
import { Button } from '@vendora/ui/button';
import { Form, only, useZodForm } from '@vendora/ui/form';
import { FormField, RequiredMark } from '@vendora/ui/form-field';
import { Input } from '@vendora/ui/input';
import { CircleCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { z } from 'zod';
import { PasswordInput } from '../../../components/PasswordInput';
import { PasswordRules } from '../../../components/PasswordRules';
import { errorText, fieldText, useMsg } from '../../../lib/messages';
import { slugify } from '../../../lib/slugify';
import { signup } from './api';
import { CheckEmail } from './CheckEmail';
import { useSlugCheck } from './useSlugCheck';

type FormInput = z.input<typeof validation.signupSchema>;
type FormOutput = z.output<typeof validation.signupSchema>;

const FIELD_ERRORS: Record<string, keyof FormInput> = {
  'ER-002-001': 'slug',
  'ER-002-002': 'slug',
};
/** The kind of error that offers to log in instead. */
const TAKEN = 'taken';
const SHOP_TYPES = [
  { value: 'RETAIL_QUEUE', key: 'typeA' },
  { value: 'DINE_IN_TABLE', key: 'typeB' },
] as const;

export function SignupForm({ baseDomain }: { baseDomain: string }) {
  const t = useTranslations('signup');
  const tc = useTranslations('common');
  const locale = useLocale();
  const msg = useMsg();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    showErrors,
    watch,
    formState: { errors, isSubmitting, isSubmitted },
  } = useZodForm(validation.signupSchema, {
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      shopName: '',
      slug: '',
      shopType: 'RETAIL_QUEUE',
      locale,
    },
  });
  const slug = watch('slug').trim().toLowerCase();
  const check = useSlugCheck(slug);

  async function onSubmit(values: FormOutput) {
    setFailure(null);
    try {
      await signup(values);
      setSentTo(values.email);
    } catch (error) {
      if (!(error instanceof ApiError)) return setFailure(tc('failed'));
      if (error.errorCode === 'ER-001-010') {
        return setError('email', { type: TAKEN, message: error.displayMessage }, { shouldFocus: true });
      }
      const field = FIELD_ERRORS[error.errorCode];
      const messages = field ? { [field]: error.displayMessage } : error.fieldErrors();
      if (!showErrors(messages)) setFailure(errorText(error, tc('failed')));
    }
  }

  if (sentTo) return <CheckEmail email={sentTo} msg={msg} />;

  const slugShown = check.kind === 'ok' || check.kind === 'bad' ? check.normalized : slug;
  const slugError = fieldText(msg, errors.slug?.message) ?? (check.kind === 'bad' ? msg(check.key) : null);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t('title')}</h1>
        <p className="text-muted-foreground">{t('description')}</p>
      </div>
      <Form
        requiredNote={tc('requiredNote')}
        // Without JavaScript a GET would put the password in the URL.
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-8 rounded-card border border-border bg-surface p-5 sm:p-8"
      >
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 text-lg font-semibold text-foreground">{t('account')}</legend>
          <FormField required label={t('fullName')} error={fieldText(msg, errors.fullName?.message)}>
            <Input autoComplete="name" {...only.letters(register('fullName'), 120)} />
          </FormField>
          <FormField
            required
            label={t('email')}
            error={fieldText(msg, errors.email?.message)}
            details={
              errors.email?.type === TAKEN ? (
                <div className="flex gap-5" onClick={() => rememberLogin('owner', getValues('email'))}>
                  <a
                    href="/admin/login"
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-readable hover:underline"
                  >
                    {tc('login')}
                  </a>
                  <a
                    href="/admin/forgot-password"
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-readable hover:underline"
                  >
                    {tc('forgotPassword')}
                  </a>
                </div>
              ) : null
            }
          >
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              {...only.email(register('email'), 254)}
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
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 text-lg font-semibold text-foreground">{t('shop')}</legend>
          <FormField required label={t('shopName')} error={fieldText(msg, errors.shopName?.message)}>
            <Input
              maxLength={120}
              autoComplete="organization"
              {...register('shopName', {
                onChange: (e: { target: { value: string } }) => {
                  if (!slugEdited) setValue('slug', slugify(e.target.value), { shouldValidate: isSubmitted });
                },
              })}
            />
          </FormField>
          <div className="flex flex-col gap-1.5">
            <FormField required label={t('slug')} hint={t('slugHint')} error={slugError}>
              <Input
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                {...only.slug(register('slug', { onChange: () => setSlugEdited(true) }), 40)}
              />
            </FormField>
            {slugShown ? (
              <p className="text-sm font-medium break-all">{`${baseDomain}/s/${slugShown}`}</p>
            ) : null}
            {check.kind === 'ok' && !slugError ? (
              <p role="status" className="flex items-center gap-1 text-xs text-success">
                <CircleCheck aria-hidden className="size-4" />
                {t('slugAvailable')}
              </p>
            ) : null}
          </div>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium text-foreground">
              {t('shopType')} <RequiredMark />
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {SHOP_TYPES.map(({ value, key }) => (
                <label
                  key={value}
                  className="flex cursor-pointer gap-3 rounded-control border border-field p-4 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input
                    type="radio"
                    value={value}
                    className="mt-1 size-4 shrink-0 accent-primary"
                    {...register('shopType')}
                  />
                  <span className="flex flex-col gap-1">
                    <span className="font-semibold text-foreground">{t(`${key}.title`)}</span>
                    <span className="text-sm text-muted-foreground">{t(`${key}.body`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <FormField
            required
            label={t('locale')}
            hint={t('localeHint')}
            error={fieldText(msg, errors.locale?.message)}
          >
            <select
              {...register('locale')}
              className="min-h-11 w-full rounded-control border border-field bg-surface px-3 text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <option value="th">{t('languages.th')}</option>
              <option value="en">{t('languages.en')}</option>
            </select>
          </FormField>
        </fieldset>

        {failure ? (
          <p role="alert" className="rounded-control bg-danger/10 p-3 text-sm text-danger">
            {failure}
          </p>
        ) : null}
        <Button
          type="submit"
          className="min-h-12 text-base"
          disabled={isSubmitting || check.kind === 'checking' || check.kind === 'bad'}
        >
          {t('submit')}
        </Button>
      </Form>
      <p className="text-center text-sm">
        {t('haveAccount')}{' '}
        <a
          href="/admin/login"
          className="inline-flex min-h-11 items-center font-semibold text-primary-readable hover:underline"
        >
          {tc('login')}
        </a>
      </p>
    </div>
  );
}
