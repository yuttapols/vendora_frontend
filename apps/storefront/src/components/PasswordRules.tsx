import { validation } from '@vendora/api-client';
import { Checklist } from '@vendora/ui/checklist';
import { useTranslations } from 'next-intl';

/** The rules of a new password (BR-U2), ticked off while typing. */
export function PasswordRules({ value }: { value: string }) {
  const t = useTranslations('common.passwordRules');
  const met = validation.passwordRules(value);
  return (
    <Checklist
      items={(['length', 'letter', 'digit'] as const).map((rule) => ({ label: t(rule), met: met[rule] }))}
      metLabel={t('met')}
      missingLabel={t('missing')}
    />
  );
}
