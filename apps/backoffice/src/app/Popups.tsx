import { PopupHost } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

/** Draws popup.confirm in the current language. Mounted once, in Providers. */
export function Popups() {
  const { t } = useTranslation();
  return (
    <PopupHost
      labels={{
        confirm: t('popup.confirm'),
        cancel: t('popup.cancel'),
      }}
    />
  );
}
