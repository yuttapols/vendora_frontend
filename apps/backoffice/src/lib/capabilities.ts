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
