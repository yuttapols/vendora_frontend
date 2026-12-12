import { PopupHost } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

/** Draws popup.error / popup.warning / popup.confirm in the current language. Mounted once, in Providers. */
export function Popups() {
  const { t } = useTranslation();
  return (
    <PopupHost
      labels={{
        ok: t('popup.ok'),
        confirm: t('popup.confirm'),
        cancel: t('popup.cancel'),
        error: t('popup.error'),
        warning: t('popup.warning'),
      }}
    />
  );
}
