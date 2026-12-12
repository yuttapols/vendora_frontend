import { unwrap, type components } from '@vendora/api-client';
import { browserApi } from '../../../lib/api';

export type SignupBody = components['schemas']['SignupRequest'];
export type SlugAvailability = components['schemas']['SlugAvailabilityResponse'];

export async function slugAvailability(slug: string): Promise<SlugAvailability> {
  return (
    unwrap(await browserApi.GET('/api/v1/signup/slug-availability', { params: { query: { slug } } })) ?? {}
  );
}

export async function signup(body: SignupBody): Promise<void> {
  await browserApi.POST('/api/v1/signup', { body });
}

export async function resendVerification(email: string): Promise<void> {
  await browserApi.POST('/api/v1/signup/resend-verification', { body: { email } });
}
