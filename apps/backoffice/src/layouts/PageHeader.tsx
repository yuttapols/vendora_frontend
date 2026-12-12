import { ChevronRight } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useCrumbs } from './shell-context';

/** Title, breadcrumb and the page's actions. The menu gives the title unless the page has its own. */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  /** A page below a menu item, e.g. one shop: adds the last crumb. */
  title?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  const fromMenu = useCrumbs();
  const crumbs = title ? [...fromMenu, { label: title }] : fromMenu;
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="font-display text-[1.75rem] leading-tight font-extrabold tracking-tight break-words text-foreground md:text-3xl md:leading-tight">
          {crumbs.at(-1)?.label ?? t('appName')}
        </h1>
        {crumbs.length > 1 ? (
          <nav aria-label={t('breadcrumb')} className="mt-1.5">
            <ol className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] font-medium text-muted-foreground">
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <Fragment key={`${i}-${c.label}`}>
                    {i > 0 ? <ChevronRight aria-hidden className="size-3.5 shrink-0" /> : null}
                    <li className="min-w-0 break-words">
                      {last ? (
                        <span aria-current="page" className="text-primary-readable">
                          {c.label}
                        </span>
                      ) : c.to ? (
                        <Link to={c.to} className="tap-target hover:text-foreground hover:underline">
                          {c.label}
                        </Link>
                      ) : (
                        c.label
                      )}
                    </li>
                  </Fragment>
                );
              })}
            </ol>
          </nav>
        ) : null}
        {subtitle ? <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </header>
  );
}
