import { cn } from '@vendora/ui';
import { ChevronLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { MenuIcon } from './icons';
import type { MenuItem } from './menu';

interface SidebarProps {
  items: MenuItem[];
  /** rail = md icon rail / collapsed lg; drawer = phone sheet, always labelled */
  variant: 'responsive' | 'drawer';
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}

/** Navy sidebar per doc 04 §3: 72px icon rail at md, 240px at lg (collapsible), drawer on phones. */
export function Sidebar({ items, variant, collapsed = false, onToggleCollapsed, onNavigate }: SidebarProps) {
  const { t } = useTranslation();
  const labelClass = variant === 'drawer' ? '' : collapsed ? 'sr-only' : 'sr-only lg:not-sr-only lg:truncate';

  return (
    <nav
      aria-label={t('menu.title')}
      className={cn(
        'flex h-full flex-col bg-brand-navy text-white',
        variant === 'responsive' && (collapsed ? 'w-[72px]' : 'w-[72px] lg:w-60'),
      )}
    >
      <div className="flex h-16 items-center gap-2 px-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-lg font-bold">
          V
        </span>
        <span className={cn('text-lg font-semibold', labelClass)}>{t('appName')}</span>
      </div>

      <ul className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map((item) => (
          <li key={item.key}>
            {item.to && !item.disabled ? (
              <NavLink
                to={item.to}
                end={item.to === '/' || item.to === '/console'}
                onClick={onNavigate}
                title={t(`nav:${item.labelKey}`)}
                className={({ isActive }) =>
                  cn(
                    'relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white',
                    isActive && 'bg-white/15 text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden
                        className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-primary-300"
                      />
                    )}
                    <MenuIcon name={item.icon} />
                    <span className={labelClass}>{t(`nav:${item.labelKey}`)}</span>
                  </>
                )}
              </NavLink>
            ) : (
              <span
                aria-disabled="true"
                title={`${t(`nav:${item.labelKey}`)} · ${t('comingSoon')}`}
                className="flex min-h-11 cursor-not-allowed items-center gap-3 rounded-lg px-3 text-sm text-white/40"
              >
                <MenuIcon name={item.icon} />
                <span className={cn('flex-1', labelClass)}>{t(`nav:${item.labelKey}`)}</span>
                <span
                  className={cn(
                    'rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/60',
                    variant === 'drawer' ? '' : collapsed ? 'hidden' : 'hidden lg:inline',
                  )}
                >
                  {t('comingSoon')}
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>

      {variant === 'responsive' && onToggleCollapsed && (
        <div className="hidden border-t border-white/10 p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? t('menu.expand') : t('menu.collapse')}
            aria-expanded={!collapsed}
            className="grid min-h-11 w-full place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft
              aria-hidden
              className={cn('size-5 transition-transform', collapsed && 'rotate-180')}
            />
          </button>
        </div>
      )}
    </nav>
  );
}
