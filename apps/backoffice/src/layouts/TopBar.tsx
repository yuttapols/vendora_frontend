import { Button, cn, popup } from '@vendora/ui';
import type { Locale } from '@vendora/i18n';
import { LogOut, Menu, Monitor, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAuth } from '../lib/auth-store';
import { chooseLocale, currentLocale } from '../lib/i18n';
import { errorText } from '../lib/messages';
import { initialOf } from '../lib/text';
import { saveColorScheme, storedColorScheme, type ColorScheme } from '../lib/theme';

const NEXT_SCHEME: Record<ColorScheme, ColorScheme> = { system: 'light', light: 'dark', dark: 'system' };
const SCHEME_ICON = { system: Monitor, light: Sun, dark: Moon };

export function TopBar({ title, onOpenMenu }: { title: string; onOpenMenu: () => void }) {
  const { t } = useTranslation(['common', 'auth']);
  const navigate = useNavigate();
  const me = useAuth((s) => s.me);
  const logout = useAuth((s) => s.logout);
  const [scheme, setScheme] = useState<ColorScheme>(storedColorScheme);
  const locale = currentLocale();
  const otherLocale: Locale = locale === 'th' ? 'en' : 'th';
  const SchemeIcon = SCHEME_ICON[scheme];
  const initial = initialOf(me?.user?.fullName || me?.user?.email);

  function cycleScheme() {
    const next = NEXT_SCHEME[scheme];
    saveColorScheme(next);
    setScheme(next);
  }

  async function onLogout() {
    const sure = await popup.confirm({
      title: t('account.logoutTitle'),
      body: t('account.logoutBody'),
      confirmLabel: t('account.logout'),
    });
    if (!sure) return;
    try {
      await logout();
    } catch (error) {
      void popup.error(errorText(error, t('auth:networkError')));
      return;
    }
    navigate('/login', { replace: true });
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label={t('menu.open')}
        onClick={onOpenMenu}
      >
        <Menu aria-hidden className="size-5" />
      </Button>
      <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-foreground">{title}</h1>

      <span className="hidden max-w-56 truncate rounded-full border border-border px-3 py-1 text-sm text-muted-foreground sm:inline">
        {me?.company?.name ? `${t('shop.label')}: ${me.company.name}` : t('console.label')}
      </span>

      <Button
        variant="ghost"
        size="sm"
        title={t('language.label')}
        lang={otherLocale}
        onClick={() => chooseLocale(otherLocale)}
      >
        {t(`language.${otherLocale}`)}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`${t('colorScheme.label')}: ${t(`colorScheme.${scheme}`)}`}
        onClick={cycleScheme}
      >
        <SchemeIcon aria-hidden className="size-5" />
      </Button>
      <span
        aria-hidden
        className={cn(
          'hidden size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-on-primary sm:grid',
        )}
      >
        {initial}
      </span>
      <Button variant="ghost" size="icon" aria-label={t('account.logout')} onClick={() => void onLogout()}>
        <LogOut aria-hidden className="size-5" />
      </Button>
    </header>
  );
}
