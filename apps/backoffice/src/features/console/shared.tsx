import { Card, StatusPill } from '@vendora/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// The platform runs on Thai time; per-shop timezones arrive with the profile timezone field.
export const PLATFORM_TZ = 'Asia/Bangkok';

const COMPANY_TONE = { ACTIVE: 'success', PENDING_VERIFICATION: 'warning', SUSPENDED: 'danger' } as const;
const USER_TONE = { ACTIVE: 'success', INVITED: 'warning', DISABLED: 'neutral' } as const;

export function CompanyStatusBadge({ status }: { status?: string }) {
  const { t } = useTranslation('console');
  const key = (status ?? 'ACTIVE') as keyof typeof COMPANY_TONE;
  return <StatusPill tone={COMPANY_TONE[key] ?? 'neutral'}>{t(`status.${key}`)}</StatusPill>;
}

export function UserStatusBadge({ status }: { status?: string }) {
  const { t } = useTranslation('console');
  const key = (status ?? 'ACTIVE') as keyof typeof USER_TONE;
  return <StatusPill tone={USER_TONE[key] ?? 'neutral'}>{t(`users.userStatus.${key}`)}</StatusPill>;
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <Card className="gap-1">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <strong className="font-display text-2xl font-extrabold tracking-tight text-foreground tabular-nums">
        {value}
      </strong>
      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
    </Card>
  );
}

export const selectClass =
  'min-h-control rounded-control border border-field bg-surface px-3 text-sm text-foreground';
