import { Button } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { errorText } from '../lib/messages';

/** Shown in place of data that could not be loaded. */
export function LoadFailed({ error, onRetry }: { error?: unknown; onRetry: () => void }) {
  const { t } = useTranslation('auth');
  return (
    <div role="alert" className="flex flex-col items-center gap-3 p-6 text-center text-sm">
      <p>{errorText(error, t('networkError'))}</p>
      <Button variant="secondary" onClick={onRetry}>
        {t('retry')}
      </Button>
    </div>
  );
}
