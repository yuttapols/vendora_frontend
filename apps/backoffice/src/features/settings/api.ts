import { unwrap, type components } from '@vendora/api-client';
import { api } from '../../lib/api';
import type { BusinessHour, PaymentSettings, Profile, Theme } from './schema';

type SlugAvailability = components['schemas']['SlugAvailabilityResponse'];

export async function getProfile(): Promise<Profile> {
  return (
    unwrap(await api.GET('/api/v1/admin/settings/profile')) ?? { name: '', slug: '', defaultLocale: 'th' }
  );
}
export async function putProfile(body: Profile): Promise<Profile | undefined> {
  return unwrap(await api.PUT('/api/v1/admin/settings/profile', { body }));
}

export async function getHours(): Promise<components['schemas']['BusinessHourDto'][]> {
  return unwrap(await api.GET('/api/v1/admin/settings/business-hours')) ?? [];
}
export async function putHours(days: BusinessHour[]): Promise<void> {
  const body = days.map((d) => ({
    dayOfWeek: d.dayOfWeek,
    closed: d.closed,
    open: d.closed ? undefined : (d.open ?? undefined),
    close: d.closed ? undefined : (d.close ?? undefined),
  }));
  await api.PUT('/api/v1/admin/settings/business-hours', { body });
}

export async function getLogo(): Promise<components['schemas']['LogoDto']> {
  return unwrap(await api.GET('/api/v1/admin/settings/logo')) ?? {};
}
export async function uploadLogo(file: File): Promise<void> {
  const form = new FormData();
  form.append('file', file);
  // The generated type calls a binary part a string; the serializer sends the real multipart form.
  await api.POST('/api/v1/admin/settings/logo', { body: {}, bodySerializer: () => form });
}

export async function putOpenState(temporarilyClosed: boolean): Promise<void> {
  await api.PUT('/api/v1/admin/settings/open-state', { body: { temporarilyClosed } });
}

export async function getPayment(): Promise<PaymentSettings> {
  return (
    unwrap(await api.GET('/api/v1/admin/settings/payment')) ?? {
      cashEnabled: true,
      promptpayEnabled: false,
      bankTransferEnabled: false,
      slipUploadEnabled: true,
    }
  );
}
export async function putPayment(body: PaymentSettings): Promise<void> {
  await api.PUT('/api/v1/admin/settings/payment', { body });
}

export async function getTheme(): Promise<Theme> {
  return unwrap(await api.GET('/api/v1/admin/settings/theme')) ?? { preset: 'vendora' };
}
export async function putTheme(body: Theme): Promise<void> {
  await api.PUT('/api/v1/admin/settings/theme', { body });
}

export async function slugAvailability(slug: string): Promise<SlugAvailability> {
  return unwrap(await api.GET('/api/v1/signup/slug-availability', { params: { query: { slug } } })) ?? {};
}

export async function getPublicShop(slug: string) {
  return unwrap(await api.GET('/api/v1/public/shops/{slug}', { params: { path: { slug } } }));
}
