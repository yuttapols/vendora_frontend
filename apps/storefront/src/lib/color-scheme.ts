import 'server-only';
import { DARK_COOKIE } from '@vendora/ui/color-scheme';
import { cookies } from 'next/headers';

/** Light until the visitor picked dark, here or in the back office. */
export async function prefersDark(): Promise<boolean> {
  return (await cookies()).get(DARK_COOKIE)?.value === '1';
}
