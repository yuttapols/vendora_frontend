import { Button, Flag, type ButtonProps } from '@vendora/ui';
import type { Locale } from '@vendora/i18n';
import { useTranslation } from 'react-i18next';
import { chooseLocale, currentLocale } from '../lib/i18n';

/** Thai or English: shows the one a press changes to. */
export function LanguageButton({ variant }: Pick<ButtonProps, 'variant'>) {
  const { t } = useTranslation();
  const other: Locale = currentLocale() === 'th' ? 'en' : 'th';
  return (
    <Button
      variant={variant}
      size="sm"
      aria-label={`${t('language.label')}: ${t(`language.${other}`)}`}
      onClick={() => chooseLocale(other)}
      className="min-w-control"
    >
      <Flag locale={other} />
      <span className="text-[0.8125rem] uppercase max-sm:hidden">{other}</span>
    </Button>
  );
}
