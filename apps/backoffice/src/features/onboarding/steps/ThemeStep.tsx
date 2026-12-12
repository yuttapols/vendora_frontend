import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../lib/auth-store';
import { putTheme } from '../../settings/api';
import { ThemeForm } from '../../settings/components/ThemeForm';
import { settingsKeys, useTheme } from '../../settings/queries';
import { Pending } from '../../settings/SettingsLayout';
import { adoptTheme } from '../../settings/ThemeSettings';
import { useSave } from '../../settings/useSave';
import type { StepProps } from './types';

export function ThemeStep({ onNext, actions }: StepProps) {
  const { t } = useTranslation('onboarding');
  const query = useTheme();
  const { data } = query;
  const shopName = useAuth((s) => s.me?.company?.name ?? '');
  const save = useSave(putTheme, settingsKeys.theme, adoptTheme);
  if (!data) return <Pending query={query} />;
  return (
    <ThemeForm
      initial={data}
      shopName={shopName}
      saving={save.isPending}
      submitLabel={t('saveNext')}
      extraActions={actions}
      onSave={(v) => void save.mutateAsync(v).then(onNext, () => {})}
    />
  );
}
