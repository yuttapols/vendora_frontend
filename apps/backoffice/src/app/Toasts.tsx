import { Toaster } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

export function Toasts() {
  const { t } = useTranslation();
  return (
    <Toaster
      labels={{
        success: t('toast.success'),
        info: t('toast.info'),
        warning: t('toast.warning'),
        danger: t('toast.danger'),
        now: t('toast.now'),
        close: t('toast.close'),
      }}
    />
  );
}
