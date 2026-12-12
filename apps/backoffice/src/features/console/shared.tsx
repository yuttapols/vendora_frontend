import { Badge, Card } from '@vendora/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// The platform runs on Thai time; per-shop timezones arrive with the profile timezone field.
export const PLATFORM_TZ = 'Asia/Bangkok';

const COMPANY_TONE = { ACTIVE: 'success', PENDING_VERIFICATION: 'warning', SUSPENDED: 'danger' } as const;
const USER_TONE = { ACTIVE: 'success', INVITED: 'warning', DISABLED: 'neutral' } as const;

export function CompanyStatusBadge({ status }: { status?: string }) {
  const { t } = useTranslation('console');
  const key = (status ?? 'ACTIVE') as keyof typeof COMPANY_TONE;
  return <Badge tone={COMPANY_TONE[key] ?? 'neutral'}>{t(`status.${key}`)}</Badge>;
}

export function UserStatusBadge({ status }: { status?: string }) {
  const { t } = useTranslation('console');
  const key = (status ?? 'ACTIVE') as keyof typeof USER_TONE;
  return <Badge tone={USER_TONE[key] ?? 'neutral'}>{t(`users.userStatus.${key}`)}</Badge>;
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <strong className="text-2xl font-extrabold tabular-nums">{value}</strong>
      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
    </Card>
  );
}

export const selectClass = 'min-h-11 rounded-lg border border-border bg-surface px-3 text-sm';
