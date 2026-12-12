import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { AcceptInvitePage } from '../features/auth/AcceptInvitePage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage';
import { VerifyEmailPage } from '../features/auth/VerifyEmailPage';
import { DashboardPlaceholder } from '../features/dashboard/DashboardPlaceholder';
import { StatusPage } from '../features/errors/StatusPage';
import { AppShell } from '../layouts/AppShell';
import { useAuth } from '../lib/auth-store';
import { roleOf } from '../lib/capabilities';
import { RequireAuth } from './RequireAuth';

function Home() {
  const role = useAuth((s) => roleOf(s.me));
  return role === 'SUPER_ADMIN' ? <Navigate to="/console" replace /> : <DashboardPlaceholder />;
}

export const routes: RouteObject[] = [
  // Outside AppShell; paths match the links in backend emails (EmailLinks)
  { path: '/login', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/accept-invite', element: <AcceptInvitePage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Home /> },
          {
            path: 'console',
            element: <RequireAuth roles={['SUPER_ADMIN']} />,
            children: [{ index: true, element: <DashboardPlaceholder /> }],
          },
          { path: '403', element: <StatusPage kind="forbidden" /> },
          { path: '*', element: <StatusPage kind="notFound" /> },
        ],
      },
    ],
  },
];

export function createRouter() {
  return createBrowserRouter(routes, { basename: '/admin' });
}
