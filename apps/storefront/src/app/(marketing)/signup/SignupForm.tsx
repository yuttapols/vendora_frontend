'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, validation } from '@vendora/api-client';
import { Button } from '@vendora/ui/button';
import { FormField } from '@vendora/ui/form-field';
import { Input } from '@vendora/ui/input';
import { CircleCheck, Eye, EyeOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ComponentProps } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { errorText, fieldText, useMsg } from '../../../lib/messages';
import { slugify } from '../../../lib/slugify';
import { signup } from './api';
import { CheckEmail } from './CheckEmail';
import { useSlugCheck } from './useSlugCheck';

type FormInput = z.input<typeof validation.signupSchema>;
type FormOutput = z.output<typeof validation.signupSchema>;

const FIELDS = ['email', 'password', 'fullName', 'shopName', 'slug', 'shopType', 'locale'] as const;
const FIELD_ERRORS: Record<string, (typeof FIELDS)[number]> = {
  'ER-001-010': 'email',
  'ER-002-001': 'slug',
  'ER-002-002': 'slug',
};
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
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(validation.signupSchema),
    defaultValues: {
      email: '',
      password: '',
      fullName: '',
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
      const field = FIELD_ERRORS[error.errorCode];
      if (field) return setError(field, { message: error.displayMessage }, { shouldFocus: true });
      const known = Object.entries(error.fieldErrors()).filter(([name]) =>
        (FIELDS as readonly string[]).includes(name),
      );
      for (const [name, message] of known) setError(name as (typeof FIELDS)[number], { message });
      if (known.length === 0) setFailure(errorText(error, tc('failed')));
    }
  }

  if (sentTo) return <CheckEmail email={sentTo} msg={msg} />;

  const slugShown = check.kind === 'ok' || check.kind === 'bad' ? check.normalized : slug;
  const slugError = fieldText(msg, errors.slug?.message) ?? (check.kind === 'bad' ? msg(check.key) : null);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('description')}</p>
      </div>
      <form
        noValidate
        // Without JavaScript a GET would put the password in the URL.
        method="post"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-8 rounded-2xl border border-border bg-surface p-5 sm:p-8"
      >
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 text-lg font-semibold">{t('account')}</legend>
          <FormField label={t('fullName')} error={fieldText(msg, errors.fullName?.message)}>
            <Input maxLength={120} autoComplete="name" {...register('fullName')} />
          </FormField>
          <FormField label={t('email')} error={fieldText(msg, errors.email?.message)}>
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
          <FormField
            label={t('password')}
            hint={t('passwordHint')}
            error={fieldText(msg, errors.password?.message)}
          >
            <PasswordInput {...register('password')} />
          </FormField>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 text-lg font-semibold">{t('shop')}</legend>
          <FormField label={t('shopName')} error={fieldText(msg, errors.shopName?.message)}>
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
            <FormField label={t('slug')} hint={t('slugHint')} error={slugError}>
              <Input
                maxLength={40}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                {...register('slug', { onChange: () => setSlugEdited(true) })}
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
            <legend className="mb-1.5 text-sm font-medium">{t('shopType')}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {SHOP_TYPES.map(({ value, key }) => (
                <label
                  key={value}
                  className="flex cursor-pointer gap-3 rounded-xl border border-border p-4 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input
                    type="radio"
                    value={value}
                    className="mt-1 size-4 shrink-0 accent-primary"
                    {...register('shopType')}
                  />
                  <span className="flex flex-col gap-1">
                    <span className="font-semibold">{t(`${key}.title`)}</span>
                    <span className="text-sm text-muted-foreground">{t(`${key}.body`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <FormField
            label={t('locale')}
            hint={t('localeHint')}
            error={fieldText(msg, errors.locale?.message)}
          >
            <select
              {...register('locale')}
              className="min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-base"
            >
              <option value="th">{t('languages.th')}</option>
              <option value="en">{t('languages.en')}</option>
            </select>
          </FormField>
        </fieldset>

        {failure ? (
          <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">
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
      </form>
      <p className="text-center text-sm">
        {t('haveAccount')}{' '}
        <a
          href="/admin/login"
          className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
        >
          {tc('login')}
        </a>
      </p>
    </div>
  );
}

/** A show/hide toggle instead of a second password field. */
function PasswordInput(props: ComponentProps<'input'>) {
  const t = useTranslations('signup');
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        autoComplete="new-password"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={200}
        className="pr-12"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t('hidePassword') : t('showPassword')}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  );
}
