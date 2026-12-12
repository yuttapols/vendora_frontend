import { Button, cn, Flag } from '@vendora/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { putProfile } from '../../settings/api';
import { settingsKeys, useProfile } from '../../settings/queries';
import { Pending } from '../../settings/SettingsLayout';
import { useSave } from '../../settings/useSave';
import type { Profile } from '../../settings/schema';
import type { StepProps } from './types';

/** The storefront's first language for new visitors (companies.default_locale). */
export function LanguageStep({ onNext, actions }: StepProps) {
  const { t } = useTranslation('onboarding');
  const query = useProfile();
  const { data } = query;
  const [locale, setLocale] = useState<'th' | 'en'>('th');
  useEffect(() => {
    if (data) setLocale(data.defaultLocale === 'en' ? 'en' : 'th');
  }, [data]);
  const save = useSave((p: Profile) => putProfile(p), settingsKeys.profile);
  if (!data) return <Pending query={query} />;
  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label={t('steps.language')} className="grid gap-3 sm:grid-cols-2">
        {(['th', 'en'] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={locale === l}
            onClick={() => setLocale(l)}
            className={cn(
              'min-h-16 rounded-card border p-4 text-left',
              locale === l ? 'border-primary ring-2 ring-ring' : 'border-border hover:bg-muted',
            )}
          >
            <span className="flex items-center gap-2 font-semibold" lang={l}>
              <Flag locale={l} />
              {t(`language.${l}`)}
            </span>
            <span className="text-sm text-muted-foreground">{t(`language.${l}Hint`)}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {actions}
        <Button
          disabled={save.isPending}
          onClick={() => save.mutateAsync({ ...data, defaultLocale: locale }).then(onNext, () => {})}
        >
          {t('saveNext')}
        </Button>
      </div>
    </div>
  );
}
