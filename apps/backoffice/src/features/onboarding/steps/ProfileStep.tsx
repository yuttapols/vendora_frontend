import { useTranslation } from 'react-i18next';
import { putProfile } from '../../settings/api';
import { ProfileForm, toProfileBody } from '../../settings/components/ProfileForm';
import { syncCompany } from '../../settings/ProfileSettings';
import { settingsKeys, useProfile } from '../../settings/queries';
import { Pending } from '../../settings/SettingsLayout';
import { useSave } from '../../settings/useSave';
import type { ProfileFormOutput } from '../../settings/schema';
import type { StepProps } from './types';

export function ProfileStep({ onNext, actions }: StepProps) {
  const { t } = useTranslation('onboarding');
  const query = useProfile();
  const { data } = query;
  const save = useSave(
    (v: ProfileFormOutput) => putProfile(toProfileBody(v)),
    settingsKeys.profile,
    (v) => syncCompany({ name: v.name, slug: v.slug }),
  );
  if (!data) return <Pending query={query} />;
  return (
    <ProfileForm
      compact
      initial={data}
      submitLabel={t('saveNext')}
      extraActions={actions}
      onSave={async (v) => {
        await save.mutateAsync(v);
        onNext();
      }}
    />
  );
}
