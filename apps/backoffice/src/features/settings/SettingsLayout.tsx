import { cn } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { LoadFailed } from '../../app/LoadFailed';

const TABS = ['profile', 'hours', 'payment', 'theme'] as const;

export function SettingsLayout() {
  const { t } = useTranslation('settings');
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <nav aria-label={t('title')} className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ul className="flex gap-2">
          {TABS.map((tab) => (
            <li key={tab}>
              <NavLink
                to={`/settings/${tab}`}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center whitespace-nowrap rounded-full border px-4 text-sm font-medium',
                    isActive
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-border bg-surface hover:bg-muted',
                  )
                }
              >
                {t(`tabs.${tab}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </div>
  );
}

export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-card border border-border bg-surface p-4 md:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Loading() {
  const { t } = useTranslation();
  return (
    <p role="status" className="p-6 text-center text-sm text-muted-foreground">
      {t('loading')}
    </p>
  );
}

/** What a page shows while its query has no data yet: loading, or the error with a retry button. */
export function Pending({ query }: { query: { error: unknown; refetch: () => unknown } }) {
  return query.error ? <LoadFailed error={query.error} onRetry={() => void query.refetch()} /> : <Loading />;
}
