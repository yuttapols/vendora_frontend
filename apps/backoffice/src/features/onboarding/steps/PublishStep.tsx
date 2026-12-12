import { Button } from '@vendora/ui';
import { CircleCheck, CircleDashed } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { OnboardingStatus } from '../api';

const CHECKS = [
  ['profileDone', 'profile'],
  ['logoDone', 'logo'],
  ['hoursDone', 'hours'],
  ['paymentDone', 'payment'],
  ['themeDone', 'theme'],
] as const;

/** Publishing needs at least one payment method (BR-C7); logo and theme are optional. */
export function PublishStep({
  status,
  onPublish,
  publishing,
  actions,
}: {
  status: OnboardingStatus;
  onPublish: () => void;
  publishing: boolean;
  actions: React.ReactNode;
}) {
  const { t } = useTranslation('onboarding');
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {CHECKS.map(([flag, step]) => {
          const done = !!status[flag];
          const Icon = done ? CircleCheck : CircleDashed;
          return (
            <li key={flag} className="flex items-center gap-2 text-sm">
              <Icon aria-hidden className={done ? 'size-5 text-success' : 'size-5 text-muted-foreground'} />
              <span>{t(`steps.${step}`)}</span>
              <span className="sr-only">{done ? t('done') : t('notDone')}</span>
            </li>
          );
        })}
      </ul>
      {!status.paymentDone ? (
        <p className="rounded-control bg-warning-soft p-3 text-sm">{t('publish.needPayment')}</p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        {actions}
        <Button disabled={!status.paymentDone || publishing} onClick={onPublish}>
          {t('publish.submit')}
        </Button>
      </div>
    </div>
  );
}
