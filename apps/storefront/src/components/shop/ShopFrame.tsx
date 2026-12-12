import { buildPalette, isPresetName, toCssVars } from '@vendora/ui/theme';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { PublicShop } from '../../lib/shop';
import { Feedback } from '../Feedback';
import { Popups } from '../Popups';
import { ShopHeader } from './ShopHeader';

function themeStyle(theme: PublicShop['theme']) {
  const preset = theme?.preset && isPresetName(theme.preset) ? theme.preset : 'vendora';
  return toCssVars(buildPalette({ preset, primaryHex: theme?.primaryHex }));
}

/** Wraps every shop page; the shop's colours are in the HTML itself, so the first paint has them. */
export function ShopFrame({
  shop,
  now,
  dark,
  children,
}: {
  shop: PublicShop | null;
  now: Date;
  dark: boolean;
  children: ReactNode;
}) {
  const t = useTranslations('common');
  return (
    <div style={themeStyle(shop?.theme)} className="shop flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3"
      >
        {t('skipToContent')}
      </a>
      <ShopHeader shop={shop} now={now} dark={dark} />
      <main id="content" className="flex-1">
        {children}
      </main>
      <Popups />
      <Feedback />
    </div>
  );
}
