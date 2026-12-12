import type { PublicShop } from './shop';

type Hours = PublicShop['hours'];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Weekday (1 = Monday, as in the API) and HH:mm on the shop's clock, not the visitor's. */
function shopClock(timezone: string | undefined, now: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone ?? 'Asia/Bangkok',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { day: WEEKDAYS.indexOf(part('weekday')) + 1, time: `${part('hour')}:${part('minute')}` };
}

const addDays = (day: number, n: number) => ((day - 1 + n + 7) % 7) + 1;

function openDay(hours: Hours, day: number): { open: string; close: string } | null {
  const entry = hours?.find((h) => h.dayOfWeek === day);
  return entry && !entry.closed && entry.open && entry.close
    ? { open: entry.open, close: entry.close }
    : null;
}

/** Closing before opening means the shop closes after midnight. */
export const closesNextDay = (open: string, close: string) => close < open;

export function todayIn(timezone: string | undefined, now: Date): number {
  return shopClock(timezone, now).day;
}

/** When the current opening ends; before dawn that may be yesterday's entry. */
export function closingTime(hours: Hours, timezone: string | undefined, now: Date): string | null {
  const { day, time } = shopClock(timezone, now);
  const yesterday = openDay(hours, addDays(day, -1));
  if (yesterday && closesNextDay(yesterday.open, yesterday.close) && time < yesterday.close) {
    return yesterday.close;
  }
  const today = openDay(hours, day);
  return today && time >= today.open ? today.close : null;
}

export interface Opening {
  inDays: number;
  day: number;
  open: string;
}

export function nextOpening(hours: Hours, timezone: string | undefined, now: Date): Opening | null {
  const { day, time } = shopClock(timezone, now);
  for (let inDays = 0; inDays <= 7; inDays++) {
    const entry = openDay(hours, addDays(day, inDays));
    if (entry && (inDays > 0 || time < entry.open)) {
      return { inDays, day: addDays(day, inDays), open: entry.open };
    }
  }
  return null;
}
