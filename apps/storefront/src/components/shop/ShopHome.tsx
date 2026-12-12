import { Banknote, Landmark, QrCode, UtensilsCrossed } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PublicShop } from '../../lib/shop';
import { ClosedState } from './ClosedState';
import { HoursList } from './HoursList';

const PAYMENTS = [
  { method: 'CASH', Icon: Banknote },
  { method: 'PROMPTPAY', Icon: QrCode },
  { method: 'BANK_TRANSFER', Icon: Landmark },
] as const;

export function ShopHome({ shop, now }: { shop: PublicShop; now: Date }) {
  const t = useTranslations('shop');
  if (shop.closedReason === 'SUSPENDED') return <ClosedState />;
  const payments = PAYMENTS.filter(({ method }) => shop.paymentMethods?.includes(method));
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <section className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-12 text-center">
        <UtensilsCrossed aria-hidden className="size-10 text-primary-readable" />
        <h1 className="text-xl font-bold">{t('menuComingSoon')}</h1>
        <p className="max-w-md leading-relaxed text-muted-foreground">{t('menuComingSoonBody')}</p>
      </section>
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
