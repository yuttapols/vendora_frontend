import { Card, CardHeader, segmentedItem, segmentedList } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { LoadFailed } from '../../app/LoadFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { useRail } from '../../layouts/shell-context';

const TABS = ['profile', 'hours', 'payment', 'theme'] as const;

export function SettingsLayout() {
  const { t } = useTranslation('settings');
  const rail = useRail();
  return (
    <>
      <PageHeader />
      {/* The full sidebar lists these pages itself. */}
      {rail ? (
        <nav aria-label={t('title')} className="max-w-full">
          <ul className={segmentedList}>
            {TABS.map((tab) => (
              <li key={tab}>
                <NavLink to={`/settings/${tab}`} className={({ isActive }) => segmentedItem(isActive)}>
                  {t(`tabs.${tab}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <Outlet />
    </>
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
    <Card className="h-auto max-w-5xl">
      <CardHeader title={title} subtitle={description} className="mb-5" />
      {children}
    </Card>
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
