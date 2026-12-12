import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@vendora/api-client';
import { getHours, getLogo, getPayment, getProfile, getPublicShop, getTheme } from './api';
import { toWeek } from './schema';

export const settingsKeys = {
  profile: ['settings', 'profile'] as const,
  logo: ['settings', 'logo'] as const,
  hours: ['settings', 'hours'] as const,
  payment: ['settings', 'payment'] as const,
  theme: ['settings', 'theme'] as const,
  onboarding: ['onboarding'] as const,
};

export const useProfile = () => useQuery({ queryKey: settingsKeys.profile, queryFn: getProfile });
export const useLogo = () => useQuery({ queryKey: settingsKeys.logo, queryFn: getLogo });
export const useHours = () =>
  useQuery({ queryKey: settingsKeys.hours, queryFn: async () => toWeek(await getHours()) });
export const usePayment = () => useQuery({ queryKey: settingsKeys.payment, queryFn: getPayment });
export const useTheme = () => useQuery({ queryKey: settingsKeys.theme, queryFn: getTheme });

const NOT_PUBLISHED = 'ER-002-005';
/** The answer to "can customers open this shop": no, it has not been opened yet. */
export const isNotPublished = (error: unknown) =>
  error instanceof ApiError && error.errorCode === NOT_PUBLISHED;

/** The shop as customers see it. */
export const usePublicShop = (slug: string) =>
  useQuery({
    queryKey: ['public-shop', slug],
    queryFn: () => getPublicShop(slug),
    // "Not open yet" is an answer, not a fault to try again.
    retry: (count, error) => count < 1 && !isNotPublished(error),
    enabled: !!slug,
  });
