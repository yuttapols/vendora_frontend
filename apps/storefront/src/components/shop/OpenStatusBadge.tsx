import { useTranslations } from 'next-intl';
import type { PublicShop } from '../../lib/shop';
import { closingTime, nextOpening } from '../../lib/shop-hours';
import { useDayName } from './useDayName';

/** Open or closed, and when that changes. Open/closed itself is the server's word, not the hours'. */
export function OpenStatusBadge({ shop, now }: { shop: PublicShop; now: Date }) {
  const t = useTranslations('shop');
  const dayName = useDayName();

  function text(): string {
    if (shop.isOpenNow) {
      const time = closingTime(shop.hours, shop.timezone, now);
      return time ? t('status.openUntil', { time }) : t('status.open');
    }
    const next = nextOpening(shop.hours, shop.timezone, now);
    const temporary = shop.closedReason === 'TEMPORARILY_CLOSED';
    if (!next) return temporary ? t('status.temporary') : t('status.closed');
    const when =
      next.inDays === 0
        ? t('opens.today', { time: next.open })
        : next.inDays === 1
          ? t('opens.tomorrow', { time: next.open })
          : t('opens.day', { day: dayName(next.day), time: next.open });
    return temporary ? t('status.temporaryUsually', { when }) : t('status.closedUntil', { when });
  }

  return (
    <p className="inline-flex items-center gap-2 text-sm font-medium">
      <span
        aria-hidden
        className={`size-2.5 shrink-0 rounded-full ${shop.isOpenNow ? 'bg-success' : 'bg-muted-foreground'}`}
      />
      {text()}
    </p>
  );
}
