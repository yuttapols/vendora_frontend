import { Sheet, SheetContent, SheetTitle, useMediaQuery } from '@vendora/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { BottomNav } from './BottomNav';
import { CommandPalette } from './CommandPalette';
import { trailOf, type MenuItem } from './menu';
import { CrumbsContext, pageWidth, RailContext, type Crumb } from './shell-context';
import { Sidebar, type ShellUser } from './Sidebar';
import { TopBar, type Notification } from './TopBar';

const COLLAPSED_KEY = 'vendora.sidebarCollapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * The frame of every back office page. It knows nothing about the session, so /ui-kit can show it too.
 * ≥1280 full sidebar (can collapse), 768–1279 icon rail, below that a drawer.
 */
export function Shell({
  items,
  root,
  user,
  notifications,
  onLogout,
  children,
}: {
  items: MenuItem[];
  /** First crumb: the shop, or the console. */
  root: Crumb;
  user: ShellUser;
  notifications?: Notification[];
  onLogout: () => void;
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const desktop = useMediaQuery('(min-width: 80rem)');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const { pathname } = useLocation();
  const rail = !desktop || collapsed;

  const trail = trailOf(items, pathname);
  const crumbs: Crumb[] = trail.length
    ? [
        root,
        ...trail.map((i) => ({
          label: t(`nav:${i.labelKey}`),
          to: i.to,
          // The sample pages of /ui-kit have no such line.
          about: i18n.exists(`nav:about.${i.key}`) ? t(`nav:about.${i.key}`) : undefined,
        })),
      ]
    : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // `code` too: on a Thai keyboard the K key types "า".
      if (!(e.metaKey || e.ctrlKey) || (e.key.toLowerCase() !== 'k' && e.code !== 'KeyK')) return;
      e.preventDefault();
      // Never on top of a question or a half-filled form.
      if (!document.querySelector('[role=dialog],[role=alertdialog]')) setSearching(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function toggleCollapsed() {
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? '0' : '1');
    } catch {
      // storage unavailable (private mode): the choice lasts for this tab only
    }
    setCollapsed(!collapsed);
  }

  return (
    <div className="flex min-h-dvh bg-background text-body">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-surface focus:p-2"
      >
        {t('skipToContent')}
      </a>
      <aside className="sticky top-0 hidden h-dvh shrink-0 md:block">
        <Sidebar items={items} user={user} rail={rail} onToggleRail={desktop ? toggleCollapsed : undefined} />
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="w-auto bg-sidebar p-0" aria-describedby={undefined}>
          <SheetTitle className="sr-only">{t('menu.title')}</SheetTitle>
          <Sidebar items={items} user={user} onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          user={user}
          notifications={notifications}
          menuLabel={t(desktop ? (rail ? 'menu.expand' : 'menu.collapse') : 'menu.open')}
          menuExpanded={desktop ? !rail : undefined}
          onMenu={desktop ? toggleCollapsed : () => setDrawerOpen(true)}
          onSearch={() => setSearching(true)}
          onLogout={onLogout}
        />
        <RailContext value={rail}>
          <CrumbsContext value={crumbs}>
            <main id="main" className={`${pageWidth} flex flex-1 flex-col gap-6 px-4 py-6 md:px-7`}>
              {children}
            </main>
          </CrumbsContext>
        </RailContext>
        <footer className="border-t border-border text-xs text-muted-foreground max-md:mb-[calc(3.5rem+env(safe-area-inset-bottom))]">
          <p className={`${pageWidth} px-4 py-5 md:px-7`}>
            {t('footer', { year: new Date().getFullYear() })}
          </p>
        </footer>
      </div>

      <BottomNav items={items} onMore={() => setDrawerOpen(true)} />
      <CommandPalette items={items} open={searching} onOpenChange={setSearching} />
    </div>
  );
}
