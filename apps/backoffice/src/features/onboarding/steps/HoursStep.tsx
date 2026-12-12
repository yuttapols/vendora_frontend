import { Button } from '@vendora/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { putHours } from '../../settings/api';
import { BusinessHoursEditor } from '../../settings/components/BusinessHoursEditor';
import { settingsKeys, useHours } from '../../settings/queries';
import { Pending } from '../../settings/SettingsLayout';
import { businessHoursSchema, type BusinessHour } from '../../settings/schema';
import { useSave } from '../../settings/useSave';
import type { StepProps } from './types';

export function HoursStep({ onNext, actions }: StepProps) {
  const { t } = useTranslation('onboarding');
  const query = useHours();
  const { data } = query;
  const [week, setWeek] = useState<BusinessHour[] | null>(null);
  useEffect(() => {
    if (data) setWeek(data);
  }, [data]);
  const save = useSave(putHours, settingsKeys.hours);
  if (!week) return <Pending query={query} />;
  return (
    <div className="flex flex-col gap-4">
      <BusinessHoursEditor value={week} onChange={setWeek} />
      <div className="flex flex-wrap justify-end gap-2">
        {actions}
        <Button
          disabled={!businessHoursSchema.safeParse(week).success || save.isPending}
          onClick={() => save.mutateAsync(week).then(onNext, () => {})}
        >
          {t('saveNext')}
        </Button>
      </div>
    </div>
  );
}
