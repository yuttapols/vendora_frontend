import { Avatar, cn, CountBadge, Tooltip } from '@vendora/ui';
import { ChevronRight, Lock, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router';
import { Brand } from '../app/Brand';
import { useOnline } from '../lib/useOnline';
import { MenuIcon } from './icons';
import { groupMenu, trailOf, type MenuItem } from './menu';

export interface ShellUser {
  name: string;
  /** Already translated. */
  role: string;
}

interface SidebarProps {
  items: MenuItem[];
  user: ShellUser;
  onLogout: () => void;
  /** Icons only (72px) with tooltips. */
  rail?: boolean;
  /** Left out in the drawer and on tablets, where the width is fixed. */
  onToggleRail?: () => void;
  onNavigate?: () => void;
}

const row =
  'relative flex min-h-control w-full items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime';
const iconButton =
  'grid size-control shrink-0 place-items-center rounded-control text-sidebar-muted transition-colors hover:bg-sidebar-active hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime';

/** Dark in both colour schemes: grouped menu on top, the signed-in user at the bottom. */
export function Sidebar({ items, user, onLogout, rail = false, onToggleRail, onNavigate }: SidebarProps) {
  const { t } = useTranslation();
  const online = useOnline();
  const { pathname } = useLocation();
  const openKey = trailOf(items, pathname)[0]?.key;

  const toggle = onToggleRail ? (
    <button
      type="button"
      onClick={onToggleRail}
      aria-label={rail ? t('menu.expand') : t('menu.collapse')}
      aria-expanded={!rail}
      className={iconButton}
    >
      {rail ? (
        <PanelLeftOpen aria-hidden className="size-5" />
      ) : (
        <PanelLeftClose aria-hidden className="size-5" />
      )}
    </button>
  ) : null;
  const logout = (
    <button type="button" onClick={onLogout} aria-label={t('account.logout')} className={iconButton}>
      <Lock aria-hidden className="size-4.5" />
    </button>
  );

  return (
    <nav
      aria-label={t('menu.title')}
      className={cn('flex h-full flex-col bg-sidebar text-sidebar-text', rail ? 'w-18' : 'w-65 max-w-full')}
    >
      <div
        className={cn(
          'flex shrink-0 items-center gap-2',
          rail ? 'flex-col px-3 pt-4.5 pb-1' : 'h-18 justify-between pr-4 pl-5',
        )}
      >
        <Brand className="text-white" nameClassName={rail ? 'sr-only' : undefined} />
        {toggle}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 [scrollbar-color:var(--sidebar-line)_transparent] [scrollbar-width:thin]">
        {groupMenu(items).map((group) => (
          <section key={group.key} className="mt-4">
            {rail ? (
              <div aria-hidden className="mx-3 mb-3 h-px bg-sidebar-line" />
            ) : (
              <h2 className="mb-1.5 px-3 text-[0.6875rem] leading-5 font-semibold tracking-wider text-sidebar-muted uppercase">
                {t(`nav:group.${group.key}`)}
              </h2>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.key}>
                  <Entry item={item} rail={rail} open={item.key === openKey} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className={cn('shrink-0 p-3', rail && 'flex flex-col items-center gap-1')}>
        {rail ? (
          <>
            <Avatar name={user.name} lime className="size-10" />
            <Tooltip text={t('account.logout')}>{logout}</Tooltip>
          </>
        ) : (
          <div className="flex items-center gap-3 rounded-card border border-sidebar-line bg-sidebar-active p-3">
            <Avatar name={user.name} lime className="size-10" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="flex items-center gap-1.5 text-xs text-sidebar-muted">
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 shrink-0 rounded-pill',
                    online ? 'bg-success-mark' : 'bg-sidebar-muted',
                  )}
                />
                <span className="truncate">{`${user.role} · ${t(online ? 'online' : 'offline')}`}</span>
              </p>
            </div>
            <Tooltip text={t('account.logout')} side="top">
              {logout}
            </Tooltip>
          </div>
        )}
      </div>
    </nav>
  );
}

function Entry({
  item,
  rail,
  open,
  onNavigate,
}: {
  item: MenuItem;
  rail: boolean;
  open: boolean;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();
  const label = t(`nav:${item.labelKey}`);

  if (!item.to || item.disabled) {
    const soon = `${label} · ${t('comingSoon')}`;
    const entry = (
      <span
        aria-disabled="true"
        tabIndex={rail ? 0 : undefined}
        className={cn(row, 'cursor-not-allowed text-sidebar-muted', rail && 'justify-center px-0')}
      >
        <MenuIcon name={item.icon} />
        <span className={rail ? 'sr-only' : 'min-w-0 flex-1 truncate'}>{label}</span>
        {rail ? null : (
          <span className="shrink-0 rounded-pill border border-sidebar-line px-2 text-[0.6875rem] leading-5">
            {t('comingSoon')}
          </span>
        )}
      </span>
    );
    return rail ? <Tooltip text={soon}>{entry}</Tooltip> : entry;
  }

  const link = (
    <NavLink
      to={item.to}
      // A parent is only "the current page" when its submenu is not there to say which one is.
      end={!open || (Boolean(item.children) && !rail)}
      onClick={onNavigate}
      className={cn(
        row,
        rail && 'justify-center px-0',
        open ? 'bg-sidebar-active font-semibold text-white' : 'hover:bg-sidebar-active hover:text-white',
      )}
    >
      <MenuIcon name={item.icon} className={cn('size-5 shrink-0', open && 'text-lime')} />
      <span className={rail ? 'sr-only' : 'min-w-0 flex-1 truncate'}>{label}</span>
      {item.badge ? (
        <CountBadge
          count={item.badge}
          className={cn(
            'bg-sidebar-line text-white',
            rail && 'absolute top-0.5 right-0.5 bg-lime text-on-lime',
          )}
        />
      ) : null}
      {item.children && !rail ? (
        <ChevronRight
          aria-hidden
          className={cn('size-4 shrink-0 text-sidebar-muted transition-transform', open && 'rotate-90')}
        />
      ) : null}
    </NavLink>
  );
  return (
    <>
      {rail ? <Tooltip text={label}>{link}</Tooltip> : link}
      {item.children && open && !rail ? (
        <ul className="mt-1 mb-2 ml-5.5 border-l border-sidebar-line">
          {item.children.map((child) => (
            <li key={child.key}>
              <NavLink
                to={child.to ?? ''}
                end
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    '-ml-px flex min-h-11 items-center justify-between gap-2 rounded-r-control border-l-2 pr-3 pl-5 text-[0.8125rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime pointer-fine:xl:min-h-8',
                    isActive
                      ? 'border-lime font-semibold text-white'
                      : 'border-transparent text-sidebar-text hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="min-w-0 truncate">{t(`nav:${child.labelKey}`)}</span>
                    {isActive ? (
                      <span aria-hidden className="size-1.5 shrink-0 rounded-pill bg-lime" />
                    ) : null}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
