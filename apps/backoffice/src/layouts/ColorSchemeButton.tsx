import { Button, type ButtonProps } from '@vendora/ui';
import { saveColorScheme, storedColorScheme, type ColorScheme } from '@vendora/ui/color-scheme';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const NEXT: Record<ColorScheme, ColorScheme> = { light: 'dark', dark: 'system', system: 'light' };
const ICON = { system: Monitor, light: Sun, dark: Moon };

/** Light, dark, as the computer: one press for the next. */
export function ColorSchemeButton({ variant }: Pick<ButtonProps, 'variant'>) {
  const { t } = useTranslation();
  const [scheme, setScheme] = useState<ColorScheme>(storedColorScheme);
  const Icon = ICON[scheme];
  return (
    <Button
      variant={variant}
      size="icon"
      aria-label={`${t('colorScheme.label')}: ${t(`colorScheme.${scheme}`)}`}
      onClick={() => {
        saveColorScheme(NEXT[scheme]);
        setScheme(NEXT[scheme]);
      }}
    >
      <Icon aria-hidden className="size-4.5" />
    </Button>
  );
}
