import { safeHttpUrl } from '@vendora/api-client';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import type { PublicShop } from '../../lib/shop';
import { shopDisplayName } from '../../lib/shop-name';
import { ColorSchemeSwitcher } from '../ColorSchemeSwitcher';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { AccountLink } from './AccountLink';
import { OpenStatusBadge } from './OpenStatusBadge';

/** Without a shop (not found) it is a plain Vendora bar that still lets the visitor change language and colours. */
export function ShopHeader({ shop, now, dark }: { shop: PublicShop | null; now: Date; dark: boolean }) {
  const locale = useLocale();
  const t = useTranslations('common');
  const name = shop ? shopDisplayName(shop, locale) : t('appName');
  const logo = shop?.logoUrl ? safeHttpUrl(shop.logoUrl) : null;
  const suspended = shop?.closedReason === 'SUSPENDED';
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2">
        <div className="flex min-h-12 items-center gap-2">
          <Link
            href={shop?.slug ? `/s/${shop.slug}` : '/'}
            prefetch={false}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-3"
          >
            {logo ? (
              // Cloudinary already serves the logo resized; next/image would only proxy it again.
              <img src={logo} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
            ) : (
              <span
                aria-hidden
                className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-lg font-bold text-on-primary"
              >
                {/* Thai vowels that are written first would make an odd initial on their own. */}
                {Array.from(name.replace(/^[เแโใไ]/, ''))[0]}
              </span>
            )}
            <span className="line-clamp-2 min-w-0 text-lg leading-snug font-bold break-words">{name}</span>
          </Link>
          <div className="flex shrink-0 items-center">
            <ColorSchemeSwitcher initiallyDark={dark} />
            <LanguageSwitcher />
          </div>
        </div>
        {shop?.slug && !suspended ? (
          <div className="flex min-h-11 items-center justify-between gap-3">
            <OpenStatusBadge shop={shop} now={now} />
            <AccountLink slug={shop.slug} />
          </div>
        ) : null}
      </div>
    </header>
  );
}
