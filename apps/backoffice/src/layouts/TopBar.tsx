import {
  Avatar,
  Button,
  EmptyState,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  PopoverContent,
  PopoverRoot,
  PopoverTrigger,
} from '@vendora/ui';
import type { Locale } from '@vendora/i18n';
import { Bell, ChevronDown, LogOut, Menu as MenuIcon, Monitor, Moon, Search, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { chooseLocale, currentLocale } from '../lib/i18n';
import { saveColorScheme, storedColorScheme, type ColorScheme } from '../lib/theme';
import type { ShellUser } from './Sidebar';

const NEXT_SCHEME: Record<ColorScheme, ColorScheme> = { light: 'dark', dark: 'system', system: 'light' };
const SCHEME_ICON = { system: Monitor, light: Sun, dark: Moon };

export interface Notification {
  id: number | string;
  title: string;
  note: string;
}

export function TopBar({
  user,
  notifications = [],
  menuLabel,
  menuExpanded,
  onMenu,
  onSearch,
  onLogout,
}: {
  user: ShellUser;
  notifications?: Notification[];
  /** Opens the drawer on small screens, collapses the sidebar on large ones. */
  menuLabel: string;
  menuExpanded?: boolean;
  onMenu: () => void;
  onSearch: () => void;
  onLogout: () => void;
}) {
  const { t } = useTranslation();
  const [scheme, setScheme] = useState<ColorScheme>(storedColorScheme);
  const otherLocale: Locale = currentLocale() === 'th' ? 'en' : 'th';
  const SchemeIcon = SCHEME_ICON[scheme];

  function cycleScheme() {
    const next = NEXT_SCHEME[scheme];
    saveColorScheme(next);
    setScheme(next);
  }

  return (
    <header className="sticky top-0 z-20 flex h-18 items-center gap-1.5 border-b border-border bg-surface px-3 sm:gap-2.5 md:px-7">
      <Button
        variant="secondary"
        size="icon"
        aria-label={menuLabel}
        aria-expanded={menuExpanded}
        onClick={onMenu}
      >
        <MenuIcon aria-hidden className="size-4.5" />
      </Button>
      <button
        type="button"
        aria-label={t('search.label')}
        aria-keyshortcuts="Meta+K Control+K"
        onClick={onSearch}
        className="flex min-h-control min-w-control items-center gap-2.5 rounded-control border border-field bg-surface text-sm text-muted-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-md:justify-center md:w-full md:max-w-md md:bg-subtle md:px-3.5"
      >
        <Search aria-hidden className="size-4.5 shrink-0" />
        <span className="hidden flex-1 truncate text-left md:block">{t('search.label')}</span>
        <kbd className="hidden rounded-md border border-field bg-surface px-1.5 font-sans text-[0.6875rem] leading-5 font-medium md:block">
          {t('search.shortcut')}
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
        <Button
          variant="secondary"
          size="icon"
          aria-label={`${t('language.label')}: ${t(`language.${otherLocale}`)}`}
          onClick={() => chooseLocale(otherLocale)}
          className="text-xs font-bold uppercase"
        >
          {otherLocale}
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label={`${t('colorScheme.label')}: ${t(`colorScheme.${scheme}`)}`}
          onClick={cycleScheme}
        >
          <SchemeIcon aria-hidden className="size-4.5" />
        </Button>

        <PopoverRoot>
          <PopoverTrigger asChild>
            <Button
              variant="secondary"
              size="icon"
              aria-label={t(notifications.length ? 'notifications.unread' : 'notifications.label')}
              className="relative"
            >
              <Bell aria-hidden className="size-4.5" />
              {notifications.length ? (
                <span
                  aria-hidden
                  className="absolute top-2 right-2 size-2 rounded-pill bg-danger-mark ring-2 ring-surface"
                />
              ) : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label={t('notifications.label')}>
            {notifications.length ? (
              <ul className="divide-y divide-border">
                {notifications.map((n) => (
                  <li key={n.id} className="px-3 py-2.5">
                    <p className="text-sm font-semibold text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.note}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<Bell />}
                title={t('notifications.emptyTitle')}
                body={t('notifications.emptyBody')}
              />
            )}
          </PopoverContent>
        </PopoverRoot>

        <span aria-hidden className="mx-1 hidden h-8 w-px bg-border sm:block" />
        <Menu>
          <MenuTrigger asChild>
            <button
              type="button"
              aria-label={t('account.menu')}
              className="flex min-h-11 min-w-11 items-center justify-center gap-2.5 rounded-control text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Avatar name={user.name} lime className="size-10" />
              <span className="hidden max-w-44 min-w-0 lg:block">
                <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{user.role}</span>
              </span>
              <ChevronDown aria-hidden className="hidden size-4 text-muted-foreground lg:block" />
            </button>
          </MenuTrigger>
          <MenuContent>
            <MenuLabel>
              <span className="block text-sm font-semibold break-words text-foreground">{user.name}</span>
              <span className="block text-xs text-muted-foreground">{user.role}</span>
            </MenuLabel>
            <MenuSeparator />
            <MenuItem onSelect={onLogout} className="text-danger">
              <LogOut aria-hidden />
              {t('account.logout')}
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </header>
  );
}
