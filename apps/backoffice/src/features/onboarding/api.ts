import { unwrap, type components } from '@vendora/api-client';
import { api } from '../../lib/api';

export type OnboardingStatus = components['schemas']['OnboardingStatusDto'];

export async function getOnboarding(): Promise<OnboardingStatus> {
  return unwrap(await api.GET('/api/v1/admin/onboarding')) ?? {};
}

export async function publish(): Promise<OnboardingStatus> {
  return unwrap(await api.POST('/api/v1/admin/onboarding/publish')) ?? {};
}
