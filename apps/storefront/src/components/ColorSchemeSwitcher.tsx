'use client';

import { buttonVariants } from '@vendora/ui/button';
import { saveColorScheme } from '@vendora/ui/color-scheme';
import { Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';

const isDark = () => document.documentElement.classList.contains('dark');
function onSchemeChange(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ['class'] });
  return () => observer.disconnect();
}

/** Light or dark for Vendora's own pages and every shop; the back office uses the same setting. */
export function ColorSchemeSwitcher({ initiallyDark }: { initiallyDark: boolean }) {
  const t = useTranslations('common');
  const dark = useSyncExternalStore(onSchemeChange, isDark, () => initiallyDark);
  const Icon = dark ? Moon : Sun;
  return (
    <button
      type="button"
      aria-label={`${t('colorScheme.label')}: ${t(dark ? 'colorScheme.dark' : 'colorScheme.light')}`}
      className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      onClick={() => saveColorScheme(dark ? 'light' : 'dark')}
    >
      <Icon aria-hidden className="size-4.5" />
    </button>
  );
}
