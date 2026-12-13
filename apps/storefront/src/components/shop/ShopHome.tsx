import { isLocale } from '@vendora/i18n';
import { Banknote, CloudOff, Landmark, QrCode } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { MenuResult } from '../../lib/menu';
import type { PublicShop } from '../../lib/shop';
import { ClosedState } from './ClosedState';
import { HoursList } from './HoursList';
import { ShopMenu } from './ShopMenu';

const PAYMENTS = [
  { method: 'CASH', Icon: Banknote },
  { method: 'PROMPTPAY', Icon: QrCode },
  { method: 'BANK_TRANSFER', Icon: Landmark },
] as const;

/** `menu` is null when it was not asked for (a suspended shop). A missing menu is handled by the page. */
export function ShopHome({ shop, menu, now }: { shop: PublicShop; menu: MenuResult | null; now: Date }) {
  const t = useTranslations('shop');
  const current = useLocale();
  const locale = isLocale(current) ? current : 'th';
  if (shop.closedReason === 'SUSPENDED' || !menu || menu.state === 'suspended') return <ClosedState />;
  const payments = PAYMENTS.filter(({ method }) => shop.paymentMethods?.includes(method));
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      {menu.state === 'ok' ? (
        <ShopMenu menu={menu.menu} locale={locale} />
      ) : (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-12 text-center">
          <CloudOff aria-hidden className="size-10 text-muted-foreground" />
          <h1 className="text-xl font-bold">{t('menu.unavailable')}</h1>
          <p className="max-w-md leading-relaxed text-muted-foreground">{t('menu.unavailableBody')}</p>
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        <section className="rounded-2xl border border-border bg-surface p-3">
          <h2 className="px-3 py-2 font-semibold">{t('hoursTitle')}</h2>
          <HoursList shop={shop} now={now} />
        </section>
        {payments.length > 0 ? (
          <section className="self-start rounded-2xl border border-border bg-surface p-3">
            <h2 className="px-3 py-2 font-semibold">{t('paymentsTitle')}</h2>
            <ul className="flex flex-col">
              {payments.map(({ method, Icon }) => (
                <li key={method} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <Icon aria-hidden className="size-5 shrink-0 text-primary-readable" />
                  <span>{t(`payments.${method}`)}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
