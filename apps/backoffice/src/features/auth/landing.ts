import { safeRedirect } from '@vendora/api-client';
import type { MeResponse } from '../../lib/auth-store';
import { roleOf } from '../../lib/capabilities';
import { onboardingStatus } from './api';

/** Where to go after a session starts: console for SUPER_ADMIN, the wizard until the shop is published, else ?next=. */
export async function landingPath(me: MeResponse | null, next?: string | null): Promise<string> {
  const role = roleOf(me);
  const target = safeRedirect(next);
  if (role === 'SUPER_ADMIN') {
    return target === '/console' || target.startsWith('/console/') ? target : '/console';
  }
  if (role === 'ADMIN_COMPANY') {
    try {
      if (!(await onboardingStatus()).published) return '/onboarding';
    } catch {
      // the dashboard still works; the wizard is reachable from the shop's first page
    }
  }
  return target;
}
