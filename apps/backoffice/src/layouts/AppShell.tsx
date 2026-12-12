import { popup, toast } from '@vendora/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';
import { useAuth } from '../lib/auth-store';
import { roleOf } from '../lib/capabilities';
import { errorText } from '../lib/messages';
import { buildMenu } from './menu';
import { Shell } from './Shell';

/** The shell for the signed-in user. */
export function AppShell() {
  const { t } = useTranslation(['common', 'auth']);
  const me = useAuth((s) => s.me);
  const logout = useAuth((s) => s.logout);
  const items = useMemo(() => (me ? buildMenu(me) : []), [me]);
  const role = roleOf(me);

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
      toast.error(errorText(error, t('auth:networkError')));
      return;
    }
    // Out of this app: the landing page belongs to the storefront.
    window.location.replace('/');
  }

  return (
    <Shell
      items={items}
      root={{ label: me?.company?.name || t('appName'), to: '/' }}
      user={{ name: me?.user?.fullName || me?.user?.email || '', role: role ? t(`role.${role}`) : '' }}
      onLogout={() => void onLogout()}
    >
      <Outlet />
    </Shell>
  );
}
