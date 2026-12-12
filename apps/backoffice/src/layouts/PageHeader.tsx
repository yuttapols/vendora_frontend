import { ChevronRight, House } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useCrumbs } from './shell-context';

/**
 * The top of every page: where it is, its name, one line about it and its actions. The menu gives all the texts
 * unless the page has its own.
 */
export function PageHeader({
  title,
  badge,
  subtitle,
  actions,
}: {
  /** A page below a menu item, e.g. one shop: adds the last crumb. */
  title?: string;
  /** State of the thing the page is about, beside its name. */
  badge?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  const fromMenu = useCrumbs();
  const crumbs = title ? [...fromMenu, { label: title }] : fromMenu;
  const about = subtitle ?? (title ? null : fromMenu.at(-1)?.about);
  return (
    <header className="flex flex-col gap-3">
      {crumbs.length > 1 ? (
        <nav aria-label={t('breadcrumb')}>
          <ol className="flex flex-wrap items-center text-[0.8125rem] leading-5 text-muted-foreground">
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <li key={`${i}-${c.label}`} className="flex min-w-0 items-center">
                  {i > 0 ? (
                    <ChevronRight aria-hidden className="mx-1.5 size-3.5 shrink-0 opacity-60" />
                  ) : null}
                  {last ? (
                    <span aria-current="page" className="min-w-0 font-medium break-words text-foreground">
                      {c.label}
                    </span>
                  ) : c.to ? (
                    <Link
                      to={c.to}
                      className="tap-target inline-flex min-w-0 items-center gap-1.5 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      {i === 0 ? <House aria-hidden className="size-3.5 shrink-0" /> : null}
                      <span className="min-w-0 break-words">{c.label}</span>
                    </Link>
                  ) : (
                    c.label
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h1 className="font-display text-2xl leading-9 font-bold tracking-tight break-words text-foreground md:text-[1.75rem] md:leading-10">
              {crumbs.at(-1)?.label ?? t('appName')}
            </h1>
            {badge}
          </div>
          {about ? <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{about}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>
    </header>
  );
}
