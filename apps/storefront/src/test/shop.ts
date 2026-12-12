import type { PublicShop } from '../lib/shop';

/** Open 09:00–20:00 every day except Sunday; Friday runs past midnight. */
export function shopFixture(over: Partial<PublicShop> = {}): PublicShop {
  return {
    slug: 'baan-somtam',
    name: 'ร้านก๋วยเตี๋ยวเรือป้าแดงสูตรต้นตำรับอยุธยา',
    shopType: 'RETAIL_QUEUE',
    theme: { preset: 'sunset' },
    defaultLocale: 'th',
    hours: [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
      dayOfWeek,
      closed: dayOfWeek === 7,
      open: '09:00',
      close: dayOfWeek === 5 ? '02:00' : '20:00',
    })),
    timezone: 'Asia/Bangkok',
    isOpenNow: true,
    paymentMethods: ['CASH', 'PROMPTPAY'],
    capabilities: [],
    ...over,
  };
}

/** A Bangkok wall-clock time in the week of Monday 2026-12-07. */
export const bkk = (day: 1 | 2 | 3 | 4 | 5 | 6 | 7, hhmm: string) =>
  new Date(`2026-12-${String(6 + day).padStart(2, '0')}T${hhmm}:00+07:00`);
