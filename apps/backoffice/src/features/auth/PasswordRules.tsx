import { validation } from '@vendora/api-client';
import { Checklist } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

/** The rules of a new password (BR-U2), ticked off while typing. */
export function PasswordRules({ value }: { value: string }) {
  const { t } = useTranslation('auth');
  const met = validation.passwordRules(value);
  return (
    <Checklist
      items={(['length', 'letter', 'digit'] as const).map((rule) => ({
        label: t(`password.rules.${rule}`),
        met: met[rule],
      }))}
      metLabel={t('password.rules.met')}
      missingLabel={t('password.rules.missing')}
    />
  );
}
