/** Mirrors backend `com.vendora.company.service.Capability`; menus and routes come from these, never from shopType. */
export type Capability = 'QUEUE_ORDERING' | 'TABLE_ORDERING' | 'STOCK' | 'POINTS';
export type Role = 'SUPER_ADMIN' | 'ADMIN_COMPANY' | 'EMPLOYEE';

const ROLES: readonly string[] = ['SUPER_ADMIN', 'ADMIN_COMPANY', 'EMPLOYEE'];

export function hasCapability(me: { capabilities?: string[] } | null | undefined, cap: Capability): boolean {
  return me?.capabilities?.includes(cap) ?? false;
}

export function roleOf(me: { user?: { role?: string } } | null | undefined): Role | null {
  const role = me?.user?.role;
  return role && ROLES.includes(role) ? (role as Role) : null;
}

/** Mirrors `permissions` of /auth/me, e.g. ADJUST_STOCK (an employee has it only when the shop allows it). */
export type Permission = 'MANAGE_STAFF' | 'MANAGE_SETTINGS' | 'ADJUST_STOCK' | 'VIEW_REPORTS';

export function hasPermission(me: { permissions?: string[] } | null | undefined, p: Permission): boolean {
  return me?.permissions?.includes(p) ?? false;
}
