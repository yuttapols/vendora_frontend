import { hasCapability, roleOf, type Capability, type Role } from '../lib/capabilities';
import type { MeResponse } from '../lib/auth-store';

export type MenuGroupKey = 'overview' | 'sales' | 'shop' | 'platform' | 'system' | 'foundation' | 'cards';

export interface MenuItem {
  key: string;
  group: MenuGroupKey;
  labelKey: string;
  to?: string;
  icon: string;
  /** Number beside the label, e.g. payments waiting. */
  badge?: number;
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

const sub = (key: string, labelKey: string, to: string, icon = 'settings'): MenuItem => ({
  key,
  labelKey,
  to,
  group: 'shop',
  icon,
});

// Order follows doc 04 §3 / §3.1. `to` is set only for screens that exist so far.
const MENU: MenuDef[] = [
  {
    key: 'consoleDashboard',
    group: 'overview',
    labelKey: 'console.dashboard',
    to: '/console',
    icon: 'dashboard',
    roles: SUPER,
  },
  {
    key: 'consoleShops',
    group: 'platform',
    labelKey: 'console.shops',
    to: '/console/shops',
    icon: 'store',
    roles: SUPER,
  },
  {
    key: 'consoleUsers',
    group: 'platform',
    labelKey: 'console.users',
    to: '/console/users',
    icon: 'users',
    roles: SUPER,
  },
  {
    key: 'consoleAudit',
    group: 'system',
    labelKey: 'console.audit',
    to: '/console/audit',
    icon: 'audit',
    roles: SUPER,
  },
  {
    key: 'consoleSystem',
    group: 'system',
    labelKey: 'console.system',
    to: '/console/system',
    icon: 'system',
    roles: SUPER,
  },

  { key: 'dashboard', group: 'overview', labelKey: 'dashboard', to: '/', icon: 'dashboard', roles: STAFF },
  {
    key: 'queueBoard',
    group: 'sales',
    labelKey: 'queueBoard',
    icon: 'queue',
    roles: STAFF,
    capability: 'QUEUE_ORDERING',
    disabled: true,
  },
  {
    key: 'tableBoard',
    group: 'sales',
    labelKey: 'tableBoard',
    icon: 'tables',
    roles: STAFF,
    capability: 'TABLE_ORDERING',
    disabled: true,
  },
  {
    key: 'tables',
    group: 'shop',
    labelKey: 'tables',
    icon: 'qr',
    roles: ADMIN,
    capability: 'TABLE_ORDERING',
    disabled: true,
  },
  { key: 'orders', group: 'sales', labelKey: 'orders', icon: 'orders', roles: STAFF, disabled: true },
  { key: 'payments', group: 'sales', labelKey: 'payments', icon: 'payments', roles: STAFF, disabled: true },
  // Employees see the catalog (and flip "sold out") and the stock; editing is checked per button (design §7).
  {
    key: 'catalog',
    group: 'shop',
    labelKey: 'catalog',
    to: '/catalog',
    icon: 'catalog',
    roles: STAFF,
    children: [
      sub('catalogProducts', 'catalogPages.products', '/catalog', 'catalog'),
      sub('catalogCategories', 'catalogPages.categories', '/catalog/categories', 'catalog'),
    ],
  },
  {
    key: 'stock',
    group: 'shop',
    labelKey: 'stock',
    to: '/stock',
    icon: 'stock',
    roles: STAFF,
    capability: 'STOCK',
    children: [
      sub('stockLevels', 'stockPages.levels', '/stock', 'stock'),
      sub('stockHistory', 'stockPages.history', '/stock/history', 'stock'),
    ],
  },
  { key: 'reports', group: 'overview', labelKey: 'reports', icon: 'reports', roles: ADMIN, disabled: true },
  {
    key: 'customers',
    group: 'sales',
    labelKey: 'customers',
    icon: 'customers',
    roles: ADMIN,
    disabled: true,
  },
  { key: 'staff', group: 'shop', labelKey: 'staff', to: '/staff', icon: 'staff', roles: ADMIN },
  {
    key: 'settings',
    group: 'shop',
    labelKey: 'settings',
    to: '/settings',
    icon: 'settings',
    roles: ADMIN,
    children: [
      sub('settingsProfile', 'settingsPages.profile', '/settings/profile'),
      sub('settingsHours', 'settingsPages.hours', '/settings/hours'),
      sub('settingsPayment', 'settingsPages.payment', '/settings/payment'),
      sub('settingsTheme', 'settingsPages.theme', '/settings/theme'),
      sub('settingsOrdering', 'settingsPages.ordering', '/settings/ordering'),
      sub('settingsQr', 'settingsPages.qr', '/settings/qr'),
    ],
  },
];

export function buildMenu(me: MeResponse): MenuItem[] {
  const role = roleOf(me);
  if (!role) return [];
  return MENU.filter((d) => d.roles.includes(role) && (!d.capability || hasCapability(me, d.capability))).map(
    ({ roles: _roles, capability: _capability, ...item }) => item,
  );
}

export interface MenuGroup {
  key: MenuGroupKey;
  items: MenuItem[];
}

/** Sidebar sections in the order their first item appears; a group with no items is left out. */
export function groupMenu(items: MenuItem[]): MenuGroup[] {
  const groups = new Map<MenuGroupKey, MenuItem[]>();
  for (const item of items) groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  return [...groups].map(([key, list]) => ({ key, items: list }));
}

const covers = (to: string | undefined, pathname: string) =>
  !!to && (to === pathname || (to !== '/' && pathname.startsWith(`${to}/`)));

/** The menu path of a page, e.g. settings → payment; the most exact route wins. */
export function trailOf(items: MenuItem[], pathname: string): MenuItem[] {
  const trails = items.flatMap((item) => [[item], ...(item.children ?? []).map((child) => [item, child])]);
  const exactness = (trail: MenuItem[]) => trail.at(-1)?.to?.length ?? 0;
  return (
    trails
      .filter((trail) => covers(trail.at(-1)?.to, pathname))
      .sort((a, b) => exactness(b) - exactness(a))[0] ?? []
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
