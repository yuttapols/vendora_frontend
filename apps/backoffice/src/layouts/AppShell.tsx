import { Sheet, SheetContent, SheetTitle } from '@vendora/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';
import { useAuth } from '../lib/auth-store';
import { BottomNav } from './BottomNav';
import { buildMenu } from './menu';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

const COLLAPSED_KEY = 'vendora.sidebarCollapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function AppShell() {
  const { t } = useTranslation();
  const me = useAuth((s) => s.me);
  const items = useMemo(() => (me ? buildMenu(me) : []), [me]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const { pathname } = useLocation();

  // Page title = the deepest menu item whose route prefixes the current path.
  const current = items
    .filter((i) => i.to && (i.to === pathname || (i.to !== '/' && pathname.startsWith(`${i.to}/`))))
    .sort((a, b) => (b.to?.length ?? 0) - (a.to?.length ?? 0))[0];

  function toggleCollapsed() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? '0' : '1');
      } catch {
        // ignore
      }
      return !c;
    });
  }

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:p-2"
      >
        {t('skipToContent')}
      </a>
      <aside className="sticky top-0 hidden h-dvh shrink-0 md:block">
        <Sidebar
          items={items}
          variant="responsive"
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
        />
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="bg-brand-navy p-0" aria-describedby={undefined}>
          <SheetTitle className="sr-only">{t('menu.title')}</SheetTitle>
          <Sidebar items={items} variant="drawer" onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={current ? t(`nav:${current.labelKey}`) : t('appName')}
          onOpenMenu={() => setDrawerOpen(true)}
        />
        <main id="main" className="flex-1 p-4 pb-24 md:p-6 md:pb-6">
          <Outlet />
        </main>
      </div>

      <BottomNav items={items} onMore={() => setDrawerOpen(true)} />
    </div>
  );
}
