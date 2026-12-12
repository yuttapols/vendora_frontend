import { hasCapability, roleOf, type Capability, type Role } from '../lib/capabilities';
import type { MeResponse } from '../lib/auth-store';

export interface MenuItem {
  key: string;
  labelKey: string;
  to?: string;
  icon: string;
  /** Planned for a later iteration: shown so the shop sees the real layout, with a "coming soon" badge. */
  disabled?: boolean;
  children?: MenuItem[];
}

interface MenuDef extends MenuItem {
  roles: Role[];
  capability?: Capability;
}

const STAFF: Role[] = ['ADMIN_COMPANY', 'EMPLOYEE'];
const ADMIN: Role[] = ['ADMIN_COMPANY'];
const SUPER: Role[] = ['SUPER_ADMIN'];

// Order follows doc 04 §3 / §3.1. `to` is set only for screens that exist in Iteration 1.
const MENU: MenuDef[] = [
  { key: 'consoleDashboard', labelKey: 'console.dashboard', to: '/console', icon: 'dashboard', roles: SUPER },
  { key: 'consoleShops', labelKey: 'console.shops', to: '/console/shops', icon: 'store', roles: SUPER },
  { key: 'consoleUsers', labelKey: 'console.users', to: '/console/users', icon: 'users', roles: SUPER },
  { key: 'consoleAudit', labelKey: 'console.audit', to: '/console/audit', icon: 'audit', roles: SUPER },
  { key: 'consoleSystem', labelKey: 'console.system', to: '/console/system', icon: 'system', roles: SUPER },

  { key: 'dashboard', labelKey: 'dashboard', to: '/', icon: 'dashboard', roles: STAFF },
  {
    key: 'queueBoard',
    labelKey: 'queueBoard',
    icon: 'queue',
    roles: STAFF,
    capability: 'QUEUE_ORDERING',
    disabled: true,
  },
  {
    key: 'tableBoard',
    labelKey: 'tableBoard',
    icon: 'tables',
    roles: STAFF,
    capability: 'TABLE_ORDERING',
    disabled: true,
  },
  {
    key: 'tables',
    labelKey: 'tables',
    icon: 'qr',
    roles: ADMIN,
    capability: 'TABLE_ORDERING',
    disabled: true,
  },
  { key: 'orders', labelKey: 'orders', icon: 'orders', roles: STAFF, disabled: true },
  { key: 'payments', labelKey: 'payments', icon: 'payments', roles: STAFF, disabled: true },
  { key: 'catalog', labelKey: 'catalog', icon: 'catalog', roles: ADMIN, disabled: true },
  { key: 'stock', labelKey: 'stock', icon: 'stock', roles: ADMIN, capability: 'STOCK', disabled: true },
  { key: 'reports', labelKey: 'reports', icon: 'reports', roles: ADMIN, disabled: true },
  { key: 'customers', labelKey: 'customers', icon: 'customers', roles: ADMIN, disabled: true },
  { key: 'staff', labelKey: 'staff', to: '/staff', icon: 'staff', roles: ADMIN },
  { key: 'settings', labelKey: 'settings', to: '/settings', icon: 'settings', roles: ADMIN },
];

export function buildMenu(me: MeResponse): MenuItem[] {
  const role = roleOf(me);
  if (!role) return [];
  return MENU.filter((d) => d.roles.includes(role) && (!d.capability || hasCapability(me, d.capability))).map(
    ({ roles: _roles, capability: _capability, ...item }) => item,
  );
}

const BOTTOM_KEYS = [
  'consoleDashboard',
  'consoleShops',
  'consoleUsers',
  'queueBoard',
  'tableBoard',
  'orders',
  'payments',
];

/** Phone bottom nav (doc 04 §5): Board, Orders, Payments; "More" (the drawer) is added by BottomNav. */
export function bottomNavItems(menu: MenuItem[]): MenuItem[] {
  return BOTTOM_KEYS.map((k) => menu.find((i) => i.key === k))
    .filter((i): i is MenuItem => i !== undefined)
    .slice(0, 3);
}
