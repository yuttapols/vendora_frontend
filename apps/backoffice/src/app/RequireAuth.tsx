import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../lib/auth-store';
import { roleOf, type Role } from '../lib/capabilities';
import { LoadFailed } from './LoadFailed';
import { Splash } from './Splash';

export function RequireAuth({ roles, children }: { roles?: Role[]; children?: ReactNode }) {
  const status = useAuth((s) => s.status);
  const role = useAuth((s) => roleOf(s.me));
  const bootstrap = useAuth((s) => s.bootstrap);
  const location = useLocation();

  if (status === 'booting') return <Splash />;
  if (status === 'unreachable') {
    return (
      <main className="grid min-h-dvh place-items-center bg-background">
        <LoadFailed onRetry={() => void bootstrap()} />
      </main>
    );
  }
  if (status === 'anonymous') {
    const next = location.pathname + location.search;
    return <Navigate to={`/login?${new URLSearchParams({ next })}`} replace />;
  }
  if (roles && (!role || !roles.includes(role))) return <Navigate to="/403" replace />;
  return children ?? <Outlet />;
}
