import { unwrap, type components } from '@vendora/api-client';
import { api } from '../../lib/api';

type LoginResponse = components['schemas']['LoginResponse'];
export type OnboardingStatus = components['schemas']['OnboardingStatusDto'];

export async function forgotPassword(email: string): Promise<void> {
  await api.POST('/api/v1/auth/forgot-password', { body: { email } });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await api.POST('/api/v1/auth/reset-password', { body: { token, newPassword } });
}

export async function verifyEmail(token: string): Promise<LoginResponse> {
  return unwrap(await api.POST('/api/v1/auth/verify-email', { body: { token } })) ?? {};
}

export async function acceptInvite(
  token: string,
  fullName: string,
  password: string,
): Promise<LoginResponse> {
  return unwrap(await api.POST('/api/v1/auth/accept-invite', { body: { token, fullName, password } })) ?? {};
}

export async function resendVerification(email: string): Promise<void> {
  await api.POST('/api/v1/signup/resend-verification', { body: { email } });
}

export async function onboardingStatus(): Promise<OnboardingStatus> {
  return unwrap(await api.GET('/api/v1/admin/onboarding')) ?? {};
}
