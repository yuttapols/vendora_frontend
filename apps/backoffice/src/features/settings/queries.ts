import { useQuery } from '@tanstack/react-query';
import { getHours, getLogo, getPayment, getProfile, getTheme } from './api';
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
