import { useTranslation } from 'react-i18next';
import { putPayment } from '../../settings/api';
import { PaymentForm } from '../../settings/components/PaymentForm';
import { toPaymentBody } from '../../settings/PaymentSettings';
import { settingsKeys, usePayment } from '../../settings/queries';
import { Pending } from '../../settings/SettingsLayout';
import type { PaymentFormOutput } from '../../settings/schema';
import { useSave } from '../../settings/useSave';
import type { StepProps } from './types';

export function PaymentStep({ onNext, actions }: StepProps) {
  const { t } = useTranslation('onboarding');
  const query = usePayment();
  const { data } = query;
  const save = useSave((v: PaymentFormOutput) => putPayment(toPaymentBody(v)), settingsKeys.payment);
  if (!data) return <Pending query={query} />;
  return (
    <PaymentForm
      initial={data}
      submitLabel={t('saveNext')}
      extraActions={actions}
      onSave={async (v) => {
        await save.mutateAsync(v);
        onNext();
      }}
    />
  );
}
