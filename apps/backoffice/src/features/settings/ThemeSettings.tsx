import { useTranslation } from 'react-i18next';
import { authStore, useAuth } from '../../lib/auth-store';
import { applyTheme } from '../../lib/theme';
import { putTheme } from './api';
import { ThemeForm } from './components/ThemeForm';
import { settingsKeys, useTheme } from './queries';
import { Pending, SettingsSection } from './SettingsLayout';
import type { Theme } from './schema';
import { useSave } from './useSave';

/** After saving, the backoffice itself switches to the new shop colours. */
export function adoptTheme(theme: Theme) {
  const me = authStore.getState().me;
  if (me?.company) authStore.setState({ me: { ...me, company: { ...me.company, theme } } });
  applyTheme(theme);
}

export function ThemeSettings() {
  const { t } = useTranslation('settings');
  const query = useTheme();
  const { data } = query;
  const shopName = useAuth((s) => s.me?.company?.name ?? '');
  const save = useSave(putTheme, settingsKeys.theme, adoptTheme);
  return (
    <SettingsSection title={t('tabs.theme')} description={t('theme.description')}>
      {data ? (
        <ThemeForm
          initial={data}
          shopName={shopName}
          saving={save.isPending}
          onSave={(v) => save.mutate(v)}
        />
      ) : (
        <Pending query={query} />
      )}
    </SettingsSection>
  );
}
