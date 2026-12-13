import { useQuery } from '@tanstack/react-query';
import { Switch } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { getOrderingSettings, putOrderingSettings } from '../stock/api';
import { Pending, SettingsSection } from './SettingsLayout';
import { useSave } from './useSave';

const key = ['settings', 'ordering'] as const;

/** What employees may do (design §2.5). The server reads it on every adjust, so a change applies at once. */
export function OrderingSettings() {
  const { t } = useTranslation('settings');
  const query = useQuery({ queryKey: key, queryFn: getOrderingSettings });
  const save = useSave(putOrderingSettings, key);
  const on = save.isPending ? save.variables.employeeCanAdjustStock : !!query.data?.employeeCanAdjustStock;
  return (
    <SettingsSection title={t('ordering.title')} description={t('ordering.description')}>
      {query.data ? (
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-medium text-foreground">{t('ordering.adjustStock')}</p>
            <p className="text-sm text-muted-foreground">
              {on ? t('ordering.adjustStockOn') : t('ordering.adjustStockOff')}
            </p>
          </div>
          <Switch
            aria-label={t('ordering.adjustStock')}
            checked={on}
            disabled={save.isPending}
            onCheckedChange={(v) => save.mutate({ employeeCanAdjustStock: v })}
          />
        </div>
      ) : (
        <Pending query={query} />
      )}
    </SettingsSection>
  );
}
