import { Button } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { LogoUploader } from '../../settings/components/LogoUploader';
import type { StepProps } from './types';

/** Optional step: the logo is saved as soon as it is picked. */
export function LogoStep({ onNext, actions }: StepProps) {
  const { t } = useTranslation('onboarding');
  return (
    <div className="flex flex-col gap-4">
      <LogoUploader />
      <div className="flex flex-wrap justify-end gap-2">
        {actions}
        <Button onClick={onNext}>{t('next')}</Button>
      </div>
    </div>
  );
}
