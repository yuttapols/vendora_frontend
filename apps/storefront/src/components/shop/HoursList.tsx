import { useTranslations } from 'next-intl';
import type { PublicShop } from '../../lib/shop';
import { closesNextDay, todayIn } from '../../lib/shop-hours';
import { useDayName } from './useDayName';

export function HoursList({ shop, now }: { shop: PublicShop; now: Date }) {
  const t = useTranslations('shop');
  const dayName = useDayName();
  const today = todayIn(shop.timezone, now);
  const days = [...(shop.hours ?? [])].sort((a, b) => (a.dayOfWeek ?? 0) - (b.dayOfWeek ?? 0));
  return (
    <ul className="flex flex-col">
      {days.map(({ dayOfWeek, closed, open, close }) => {
        const isToday = dayOfWeek === today;
        return (
          <li
            key={dayOfWeek}
            aria-current={isToday ? 'date' : undefined}
            className="flex items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-sm aria-[current=date]:bg-muted aria-[current=date]:font-semibold"
          >
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span>{dayName(dayOfWeek)}</span>
              {isToday ? <span className="text-xs text-primary-readable">{t('today')}</span> : null}
            </span>
            <span className="text-right tabular-nums">
              {closed || !open || !close
                ? t('closedDay')
                : t(closesNextDay(open, close) ? 'rangeNextDay' : 'range', { open, close })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
