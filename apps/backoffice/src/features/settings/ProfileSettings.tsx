import { useTranslation } from 'react-i18next';
import { authStore } from '../../lib/auth-store';
import { putProfile } from './api';
import { LogoUploader } from './components/LogoUploader';
import { ProfileForm, toProfileBody } from './components/ProfileForm';
import { settingsKeys, useProfile } from './queries';
import { Pending, SettingsSection } from './SettingsLayout';
import type { ProfileFormOutput } from './schema';
import { useSave } from './useSave';

/** Keeps the top bar (shop name) and links (slug) in step without a /auth/me round trip. */
export function syncCompany(patch: { name?: string; slug?: string }) {
  const me = authStore.getState().me;
  if (me?.company) authStore.setState({ me: { ...me, company: { ...me.company, ...patch } } });
}

export function ProfileSettings() {
  const { t } = useTranslation('settings');
  const query = useProfile();
  const { data } = query;
  const save = useSave(
    (v: ProfileFormOutput) => putProfile(toProfileBody(v)),
    settingsKeys.profile,
    (v) => syncCompany({ name: v.name, slug: v.slug }),
  );
  return (
    <SettingsSection title={t('tabs.profile')} description={t('profile.description')}>
      {data ? (
        <div className="flex flex-col gap-6">
          <LogoUploader />
          <ProfileForm initial={data} onSave={async (v) => void (await save.mutateAsync(v))} />
        </div>
      ) : (
        <Pending query={query} />
      )}
    </SettingsSection>
  );
}
