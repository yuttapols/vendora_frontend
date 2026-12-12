import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError } from '@vendora/api-client';
import { Button, FormField, Input, Textarea } from '@vendora/ui';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { fieldText, useMsg } from '../../../lib/messages';
import { slugAvailability } from '../api';
import { profileFormSchema, type Profile, type ProfileFormInput, type ProfileFormOutput } from '../schema';

const SLUG_REASON: Record<string, string> = {
  INVALID_FORMAT: 'validation.pattern.slug',
  RESERVED: 'error.SLUG_RESERVED',
  TAKEN: 'error.SLUG_TAKEN',
};

type SlugState = { kind: 'idle' } | { kind: 'checking' } | { kind: 'ok' } | { kind: 'bad'; key: string };

/** Shop profile; `compact` (wizard) shows only what the first step needs. */
export function ProfileForm({
  initial,
  onSave,
  compact = false,
  submitLabel,
  extraActions,
}: {
  initial: Profile;
  onSave: (value: ProfileFormOutput) => Promise<void>;
  compact?: boolean;
  submitLabel?: string;
  extraActions?: ReactNode;
}) {
  const { t } = useTranslation('settings');
  const msg = useMsg();
  const [slugState, setSlugState] = useState<SlugState>({ kind: 'idle' });
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormInput, unknown, ProfileFormOutput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: initial.name ?? '',
      nameEn: initial.nameEn ?? '',
      phone: initial.phone ?? '',
      address: initial.address ?? '',
      taxId: initial.taxId ?? '',
      defaultLocale: initial.defaultLocale === 'en' ? 'en' : 'th',
      slug: initial.slug ?? '',
    },
  });

  const slug = watch('slug').trim().toLowerCase();
  const slugChanged = slug !== (initial.slug ?? '');

  // BR-C1/BR-C2: live availability, debounced 400 ms, only when the owner edits the slug.
  useEffect(() => {
    if (!slugChanged || slug.length < 3) {
      setSlugState({ kind: 'idle' });
      return;
    }
    setSlugState({ kind: 'checking' });
    let cancelled = false;
    const id = setTimeout(() => {
      slugAvailability(slug)
        .then((r) => {
          if (cancelled) return;
          setSlugState(
            r.available
              ? { kind: 'ok' }
              : { kind: 'bad', key: SLUG_REASON[r.reason ?? ''] ?? 'error.SLUG_TAKEN' },
          );
        })
        .catch(() => !cancelled && setSlugState({ kind: 'idle' }));
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [slug, slugChanged]);

  async function submit(values: ProfileFormOutput) {
    try {
      await onSave(values);
    } catch (error) {
      if (error instanceof ApiError && ['ER-002-001', 'ER-002-002', 'ER-002-003'].includes(error.errorCode)) {
        setError('slug', { message: error.displayMessage });
        return;
      }
      const fields = error instanceof ApiError ? error.fieldErrors() : {};
      for (const [name, message] of Object.entries(fields)) {
        if (name in values) setError(name as keyof ProfileFormInput, { message });
      }
      // anything else was already reported by the caller's error toast
    }
  }

  const slugError =
    fieldText(msg, errors.slug?.message) ?? (slugState.kind === 'bad' ? msg(slugState.key) : null);

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('profile.name')} error={fieldText(msg, errors.name?.message)}>
          <Input maxLength={120} autoComplete="organization" {...register('name')} />
        </FormField>
        <FormField
          label={t('profile.nameEn')}
          hint={t('profile.nameEnHint')}
          error={fieldText(msg, errors.nameEn?.message)}
        >
          <Input maxLength={120} lang="en" {...register('nameEn')} />
        </FormField>
      </div>

      <FormField label={t('profile.slug')} hint={`${location.origin}/s/${slug || '…'}`} error={slugError}>
        <Input
          maxLength={40}
          autoCapitalize="none"
          spellCheck={false}
          inputMode="url"
          {...register('slug')}
        />
      </FormField>
      {slugState.kind === 'ok' ? (
        <p className="-mt-2 flex items-center gap-1 text-xs text-success">
          <CircleCheck aria-hidden className="size-4" />
          {t('profile.slugAvailable')}
        </p>
      ) : null}
      {slugChanged && initial.slug ? (
        <p
          role="note"
          className="flex items-start gap-2 rounded-control bg-warning-soft p-3 text-sm text-foreground"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          {t('profile.slugWarning')}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('profile.phone')} error={fieldText(msg, errors.phone?.message)}>
          <Input type="tel" inputMode="tel" autoComplete="tel" maxLength={10} {...register('phone')} />
        </FormField>
        {compact ? null : (
          <FormField label={t('profile.taxId')} error={fieldText(msg, errors.taxId?.message)}>
            <Input inputMode="numeric" maxLength={13} {...register('taxId')} />
          </FormField>
        )}
      </div>
      {compact ? null : (
        <>
          <FormField label={t('profile.address')} error={fieldText(msg, errors.address?.message)}>
            <Textarea rows={3} maxLength={500} autoComplete="street-address" {...register('address')} />
          </FormField>
          <FormField label={t('profile.defaultLocale')} hint={t('profile.defaultLocaleHint')}>
            <select
              {...register('defaultLocale')}
              className="min-h-11 w-full rounded-control border border-field bg-surface px-3 text-base text-foreground"
            >
              <option value="th">{t('language.th')}</option>
              <option value="en">{t('language.en')}</option>
            </select>
          </FormField>
        </>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {extraActions}
        <Button
          type="submit"
          disabled={isSubmitting || slugState.kind === 'checking' || slugState.kind === 'bad'}
        >
          {submitLabel ?? t('save')}
        </Button>
      </div>
    </form>
  );
}

/** PUT body from the form: optional fields that were cleared go as undefined (omitted). */
export function toProfileBody(v: ProfileFormOutput): Profile {
  return {
    name: v.name,
    nameEn: v.nameEn ?? undefined,
    phone: v.phone ?? undefined,
    address: v.address ?? undefined,
    taxId: v.taxId ?? undefined,
    defaultLocale: v.defaultLocale,
    slug: v.slug,
  };
}
