import { StatusPill } from '@vendora/ui';
import { Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

// The platform runs on Thai time; per-shop timezones arrive with the profile timezone field.
export const PLATFORM_TZ = 'Asia/Bangkok';

export const COMPANY_TONE = {
  ACTIVE: 'success',
  PENDING_VERIFICATION: 'warning',
  SUSPENDED: 'danger',
} as const;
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

/** The code of what was done, as the audit log keeps it. */
export function AuditAction({ action }: { action?: string }) {
  return (
    <code className="rounded-md bg-muted px-2 py-1 text-xs font-medium break-all text-foreground">
      {action}
    </code>
  );
}

/** The search box above a list; Enter searches. */
export function SearchForm({
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}) {
  return (
    <form role="search" onSubmit={onSubmit} className="min-w-56 flex-1 max-sm:basis-full sm:max-w-sm">
      <label className="flex min-h-control items-center gap-2.5 rounded-control border border-field bg-surface px-3 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
        <Search aria-hidden className="size-4 shrink-0" />
        <input
          type="search"
          aria-label={label}
          placeholder={placeholder}
          maxLength={100}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground pointer-coarse:text-base"
        />
      </label>
    </form>
  );
}
