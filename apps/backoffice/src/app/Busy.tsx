import { activity } from '@vendora/api-client';
import { LoadingOverlay } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

/** The loading dots for every API call of the app. */
export function Busy() {
  const { t } = useTranslation();
  return <LoadingOverlay activity={activity} label={t('loading')} />;
}
