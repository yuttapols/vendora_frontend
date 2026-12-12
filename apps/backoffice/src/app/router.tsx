import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, type RouteObject } from 'react-router';
import { AcceptInvitePage } from '../features/auth/AcceptInvitePage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage';
import { VerifyEmailPage } from '../features/auth/VerifyEmailPage';
import { DashboardPlaceholder } from '../features/dashboard/DashboardPlaceholder';
import { OnboardingWizard } from '../features/onboarding/OnboardingWizard';
import { BusinessHoursSettings } from '../features/settings/BusinessHoursSettings';
import { PaymentSettings } from '../features/settings/PaymentSettings';
import { ProfileSettings } from '../features/settings/ProfileSettings';
import { Loading, SettingsLayout } from '../features/settings/SettingsLayout';
import { ThemeSettings } from '../features/settings/ThemeSettings';
import { StaffPage } from '../features/staff/StaffPage';
import { StatusPage } from '../features/errors/StatusPage';
import { AppShell } from '../layouts/AppShell';
import { useAuth } from '../lib/auth-store';
import { roleOf } from '../lib/capabilities';
import { RequireAuth } from './RequireAuth';

// The console is only for SUPER_ADMIN, so shops never download it.
const ConsoleDashboard = lazy(() =>
  import('../features/console/ConsoleDashboard').then((m) => ({ default: m.ConsoleDashboard })),
);
const ShopsPage = lazy(() => import('../features/console/ShopsPage').then((m) => ({ default: m.ShopsPage })));
const ShopDetailPage = lazy(() =>
  import('../features/console/ShopDetailPage').then((m) => ({ default: m.ShopDetailPage })),
);
const UsersPage = lazy(() => import('../features/console/UsersPage').then((m) => ({ default: m.UsersPage })));
const AuditLogPage = lazy(() =>
  import('../features/console/AuditLogPage').then((m) => ({ default: m.AuditLogPage })),
);
const SystemPage = lazy(() =>
  import('../features/console/SystemPage').then((m) => ({ default: m.SystemPage })),
);

// Brings the QR library, which no other page needs.
const ShopQrPage = lazy(() =>
  import('../features/settings/ShopQrPage').then((m) => ({ default: m.ShopQrPage })),
);

// Catalog and stock (Iteration 2) load on first visit, with their own texts.
const CategoriesPage = lazy(() =>
  import('../features/catalog/CategoriesPage').then((m) => ({ default: m.CategoriesPage })),
);
const ProductsPage = lazy(() =>
  import('../features/catalog/ProductsPage').then((m) => ({ default: m.ProductsPage })),
);
const ProductFormPage = lazy(() =>
  import('../features/catalog/ProductFormPage').then((m) => ({ default: m.ProductFormPage })),
);
const StockPage = lazy(() => import('../features/stock/StockPage').then((m) => ({ default: m.StockPage })));
const StockHistoryPage = lazy(() =>
  import('../features/stock/StockHistoryPage').then((m) => ({ default: m.StockHistoryPage })),
);
const OrderingSettings = lazy(() =>
  import('../features/settings/OrderingSettings').then((m) => ({ default: m.OrderingSettings })),
);

const suspended = (children: ReactNode) => <Suspense fallback={<Loading />}>{children}</Suspense>;

function Home() {
  const role = useAuth((s) => roleOf(s.me));
  return role === 'SUPER_ADMIN' ? <Navigate to="/console" replace /> : <DashboardPlaceholder />;
}

// Every component in one place, with sample data, for reviewing the look. Not part of the real build.
const uiKit: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/ui-kit',
        HydrateFallback: Loading,
        lazy: async () => ({ Component: (await import('../features/ui-kit/UiKit')).UiKit }),
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('../features/ui-kit/UiKit')).Overview }),
          },
          {
            path: 'foundation',
            lazy: async () => ({ Component: (await import('../features/ui-kit/UiKit')).Foundation }),
          },
          {
            path: 'controls',
            lazy: async () => ({ Component: (await import('../features/ui-kit/UiKit')).Controls }),
          },
          { path: 'states', element: <Navigate to="/ui-kit/states/loading" replace /> },
          {
            path: 'states/:state',
            lazy: async () => ({ Component: (await import('../features/ui-kit/UiKit')).States }),
          },
        ],
      },
    ]
  : [];

export const routes: RouteObject[] = [
  ...uiKit,
  // Outside AppShell; paths match the links in backend emails (EmailLinks)
  { path: '/login', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/accept-invite', element: <AcceptInvitePage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  {
    path: '/onboarding',
    element: <RequireAuth roles={['ADMIN_COMPANY']} />,
    children: [{ index: true, element: <OnboardingWizard /> }],
  },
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
            children: [
              {
                element: (
                  <Suspense fallback={<Loading />}>
                    <Outlet />
                  </Suspense>
                ),
                children: [
                  { index: true, element: <ConsoleDashboard /> },
                  { path: 'shops', element: <ShopsPage /> },
                  { path: 'shops/:id', element: <ShopDetailPage /> },
                  { path: 'users', element: <UsersPage /> },
                  { path: 'audit', element: <AuditLogPage /> },
                  { path: 'system', element: <SystemPage /> },
                ],
              },
            ],
          },
          {
            path: 'catalog',
            element: <RequireAuth roles={['ADMIN_COMPANY', 'EMPLOYEE']} />,
            children: [
              { index: true, element: suspended(<ProductsPage />) },
              { path: 'categories', element: suspended(<CategoriesPage />) },
              {
                path: 'products',
                element: <RequireAuth roles={['ADMIN_COMPANY']} />,
                children: [
                  { path: 'new', element: suspended(<ProductFormPage />) },
                  { path: ':id', element: suspended(<ProductFormPage />) },
                ],
              },
            ],
          },
          {
            path: 'stock',
            element: <RequireAuth roles={['ADMIN_COMPANY', 'EMPLOYEE']} />,
            children: [
              { index: true, element: suspended(<StockPage />) },
              { path: 'history', element: suspended(<StockHistoryPage />) },
            ],
          },
          {
            path: 'staff',
            element: <RequireAuth roles={['ADMIN_COMPANY']} />,
            children: [{ index: true, element: <StaffPage /> }],
          },
          {
            path: 'settings',
            element: <RequireAuth roles={['ADMIN_COMPANY']} />,
            children: [
              {
                element: <SettingsLayout />,
                children: [
                  { index: true, element: <Navigate to="profile" replace /> },
                  { path: 'profile', element: <ProfileSettings /> },
                  { path: 'hours', element: <BusinessHoursSettings /> },
                  { path: 'payment', element: <PaymentSettings /> },
                  { path: 'theme', element: <ThemeSettings /> },
                  { path: 'ordering', element: suspended(<OrderingSettings />) },
                  {
                    path: 'qr',
                    element: (
                      <Suspense fallback={<Loading />}>
                        <ShopQrPage />
                      </Suspense>
                    ),
                  },
                ],
              },
            ],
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
