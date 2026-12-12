import { Button, Card } from '@vendora/ui';
import { LayoutGrid, ListOrdered, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../lib/auth-store';
import type { StepProps } from './types';

/** Read-only: chosen at signup and fixed afterwards (BR-C3). */
export function ShopTypeStep({ onNext, actions }: StepProps) {
  const { t } = useTranslation('onboarding');
  const type = useAuth((s) => s.me?.company?.shopType) === 'DINE_IN_TABLE' ? 'DINE_IN_TABLE' : 'RETAIL_QUEUE';
  const Icon = type === 'DINE_IN_TABLE' ? LayoutGrid : ListOrdered;
  return (
    <div className="flex flex-col gap-4">
      <Card className="h-auto flex-row items-start gap-4 border-primary">
        <span className="grid size-12 shrink-0 place-items-center rounded-control bg-primary-soft text-primary-readable">
          <Icon aria-hidden className="size-6" />
        </span>
        <div>
          <p className="font-semibold">{t(`shopType.${type}.title`)}</p>
          <p className="text-sm text-muted-foreground">{t(`shopType.${type}.body`)}</p>
        </div>
      </Card>
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0" />
        {t('shopType.locked')}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        {actions}
        <Button onClick={onNext}>{t('next')}</Button>
      </div>
    </div>
  );
}
