import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { popup, toast } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { errorText, msg } from '../../lib/messages';
import { settingsKeys } from './queries';

/** Save + success toast (backend success.saved) + refetch of the touched data and onboarding status. */
export function useSave<T>(
  save: (value: T) => Promise<unknown>,
  key: QueryKey,
  onDone?: (value: T) => void,
  /** The component shows `error` itself, so no toast repeats it. */
  { inlineError = false } = {},
) {
  const queryClient = useQueryClient();
  const { t } = useTranslation('auth');
  return useMutation({
    mutationFn: save,
    onSuccess: async (_r, value) => {
      toast.success(msg('success.saved'));
      onDone?.(value);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: settingsKeys.onboarding }),
      ]);
    },
    onError: (error) => {
      if (!inlineError) void popup.error(errorText(error, t('networkError')));
    },
  });
}
