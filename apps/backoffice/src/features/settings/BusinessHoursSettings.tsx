import { useQuery } from '@tanstack/react-query';
import { Button, Switch } from '@vendora/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../lib/auth-store';
import { getPublicShop, putHours, putOpenState } from './api';
import { BusinessHoursEditor } from './components/BusinessHoursEditor';
import { settingsKeys, useHours } from './queries';
import { Pending, SettingsSection } from './SettingsLayout';
import { businessHoursSchema, type BusinessHour } from './schema';
import { useSave } from './useSave';

export function BusinessHoursSettings() {
  const { t } = useTranslation('settings');
  const query = useHours();
  const { data } = query;
  const [week, setWeek] = useState<BusinessHour[] | null>(null);
  useEffect(() => {
    if (data) setWeek(data);
  }, [data]);
  const save = useSave(putHours, settingsKeys.hours);
  const valid = week ? businessHoursSchema.safeParse(week).success : false;

  return (
    <div className="flex flex-col gap-4">
      <OpenStateCard />
      <SettingsSection title={t('tabs.hours')} description={t('hours.description')}>
        {week ? (
          <div className="flex flex-col gap-4">
            <BusinessHoursEditor value={week} onChange={setWeek} />
            <div className="flex justify-end">
              <Button disabled={!valid || save.isPending} onClick={() => save.mutate(week)}>
                {t('save')}
              </Button>
            </div>
          </div>
        ) : (
          <Pending query={query} />
        )}
      </SettingsSection>
    </div>
  );
}

/** Temporary close (PUT open-state); the current state is read from the public shop view. */
function OpenStateCard() {
  const { t } = useTranslation('settings');
  const slug = useAuth((s) => s.me?.company?.slug);
  const shop = useQuery({
    queryKey: ['public-shop', slug],
    queryFn: () => getPublicShop(slug ?? ''),
    enabled: !!slug,
  });
  const closed = shop.data?.closedReason === 'TEMPORARILY_CLOSED';
  const save = useSave(putOpenState, ['public-shop', slug]);
  return (
    <SettingsSection title={t('openState.title')} description={t('openState.description')}>
      {shop.data ? (
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm">{closed ? t('openState.closedNow') : t('openState.followHours')}</p>
          <Switch
            aria-label={t('openState.toggle')}
            checked={closed}
            disabled={save.isPending}
            onCheckedChange={(v) => save.mutate(v)}
          />
        </div>
      ) : (
        <Pending query={shop} />
      )}
    </SettingsSection>
  );
}
