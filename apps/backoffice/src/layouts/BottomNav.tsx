import { cn } from '@vendora/ui';
import { Ellipsis } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { MenuIcon } from './icons';
import { bottomNavItems, type MenuItem } from './menu';

/** Phones only (< 768): 3 main items + "More", which opens the drawer (doc 04 §5). */
export function BottomNav({ items, onMore }: { items: MenuItem[]; onMore: () => void }) {
  const { t } = useTranslation();
  const cell = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium';
  return (
    <nav
      aria-label={t('menu.quick')}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {bottomNavItems(items).map((item) =>
        item.to && !item.disabled ? (
          <NavLink
            key={item.key}
            to={item.to}
            end
            className={({ isActive }) =>
              cn(cell, isActive ? 'text-primary-readable' : 'text-muted-foreground')
            }
          >
            <MenuIcon name={item.icon} />
            <span className="max-w-full truncate px-1">{t(`nav:${item.labelKey}`)}</span>
          </NavLink>
        ) : (
          <span key={item.key} aria-disabled="true" className={cn(cell, 'text-muted-foreground/50')}>
            <MenuIcon name={item.icon} />
            <span className="max-w-full truncate px-1">{t(`nav:${item.labelKey}`)}</span>
          </span>
        ),
      )}
      <button type="button" onClick={onMore} className={cn(cell, 'text-muted-foreground')}>
        <Ellipsis aria-hidden className="size-5" />
        <span>{t('nav:more')}</span>
      </button>
    </nav>
  );
}
