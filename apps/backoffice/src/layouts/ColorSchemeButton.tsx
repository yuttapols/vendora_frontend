import { Button, type ButtonProps } from '@vendora/ui';
import { saveColorScheme, storedColorScheme, type ColorScheme } from '@vendora/ui/color-scheme';
import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Light or dark, as on Vendora's own pages. */
export function ColorSchemeButton({ variant }: Pick<ButtonProps, 'variant'>) {
  const { t } = useTranslation();
  const [scheme, setScheme] = useState<ColorScheme>(storedColorScheme);
  const Icon = scheme === 'dark' ? Moon : Sun;
  const other: ColorScheme = scheme === 'dark' ? 'light' : 'dark';
  return (
    <Button
      variant={variant}
      size="icon"
      aria-label={`${t('colorScheme.label')}: ${t(`colorScheme.${scheme}`)}`}
      onClick={() => {
        saveColorScheme(other);
        setScheme(other);
      }}
    >
      <Icon aria-hidden className="size-4.5" />
    </Button>
  );
}
