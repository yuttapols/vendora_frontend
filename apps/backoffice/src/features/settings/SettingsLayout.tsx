import { Card, segmentedItem, segmentedList, LoadingDots } from '@vendora/ui';
import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router';
import { LoadFailed } from '../../app/LoadFailed';
import { PageHeader } from '../../layouts/PageHeader';
import { useRail } from '../../layouts/shell-context';

const TABS = ['profile', 'hours', 'payment', 'theme', 'ordering', 'qr'] as const;

export function SettingsLayout() {
  const { t } = useTranslation('settings');
  const rail = useRail();
  const tabs = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // On a narrow screen the tabs scroll sideways; the page you are on must not be the hidden one.
  useEffect(() => {
    tabs.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [pathname, rail]);
  return (
    <>
      <PageHeader />
      {/* The full sidebar lists these pages itself. */}
      {rail ? (
        <nav ref={tabs} aria-label={t('title')} className="max-w-full">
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

/** One subject: what it is about on the left, its fields in a card on the right. Stacked on small screens. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-10 gap-y-4 border-t border-border pt-6 first-of-type:border-t-0 first-of-type:pt-0 lg:grid-cols-[17rem_minmax(0,1fr)]"
    >
      <div>
        <h2 id={id} className="font-display text-base leading-6 font-bold text-foreground">
          {title}
        </h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <Card className="h-auto">{children}</Card>
    </section>
  );
}

export function Loading() {
  const { t } = useTranslation();
  return (
    <div className="p-10">
      <LoadingDots label={t('loading')} />
    </div>
  );
}

/** What a page shows while its query has no data yet: loading, or the error with a retry button. */
export function Pending({ query }: { query: { error: unknown; refetch: () => unknown } }) {
  return query.error ? <LoadFailed error={query.error} onRetry={() => void query.refetch()} /> : <Loading />;
}
