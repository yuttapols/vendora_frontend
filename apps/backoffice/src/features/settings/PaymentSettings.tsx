import { useTranslation } from 'react-i18next';
import { putPayment } from './api';
import { PaymentForm } from './components/PaymentForm';
import { settingsKeys, usePayment } from './queries';
import { Pending, SettingsSection } from './SettingsLayout';
import type { PaymentFormOutput, PaymentSettings as PaymentDto } from './schema';
import { useSave } from './useSave';

/** null → omitted: the generated DTO type has optional strings, not nullable ones. */
export function toPaymentBody(v: PaymentFormOutput): PaymentDto {
  return Object.fromEntries(Object.entries(v).filter(([, value]) => value !== null)) as PaymentDto;
}

export function PaymentSettings() {
  const { t } = useTranslation('settings');
  const query = usePayment();
  const { data } = query;
  const save = useSave((v: PaymentFormOutput) => putPayment(toPaymentBody(v)), settingsKeys.payment);
  return (
    <SettingsSection title={t('payment.methods')} description={t('payment.description')}>
      {data ? (
        <PaymentForm initial={data} onSave={async (v) => void (await save.mutateAsync(v))} />
      ) : (
        <Pending query={query} />
      )}
    </SettingsSection>
  );
}
