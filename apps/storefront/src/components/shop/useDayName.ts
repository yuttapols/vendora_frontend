import { useTranslations } from 'next-intl';

const DAYS = ['1', '2', '3', '4', '5', '6', '7'] as const;

/** Weekday names for the API's 1 (Monday) – 7 (Sunday). */
export function useDayName(): (day: number | undefined) => string {
  const t = useTranslations('shop.days');
  return (day) => {
    const key = DAYS[(day ?? 0) - 1];
    return key ? t(key) : '';
  };
}
