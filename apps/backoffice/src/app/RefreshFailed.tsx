import { formatDateTime } from '@vendora/i18n';
import { Notice } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../lib/i18n';
import { errorText } from '../lib/messages';

/** Above data that is still shown although loading it again failed, so nobody takes old figures for new ones. */
export function RefreshFailed({
  query,
}: {
  query: { data: unknown; error: unknown; dataUpdatedAt: number; isFetching: boolean };
}) {
  const { t } = useTranslation();
  if (!query.data || !query.error || query.isFetching) return null;
  const time = formatDateTime(new Date(query.dataUpdatedAt).toISOString(), currentLocale(), 'Asia/Bangkok');
  return (
    <Notice tone="warning" role="alert" title={t('stale.title')}>
      {errorText(query.error, t('auth:networkError'))} {t('stale.since', { time })}
    </Notice>
  );
}
