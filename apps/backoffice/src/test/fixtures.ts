import type { MeResponse } from '../lib/auth-store';

export function meFixture(
  role: 'SUPER_ADMIN' | 'ADMIN_COMPANY' | 'EMPLOYEE',
  capabilities: string[] = [],
): MeResponse {
  return {
    user: { id: 1, email: 'owner@shop.test', fullName: 'Owner', role, locale: 'th' },
    company:
      role === 'SUPER_ADMIN'
        ? undefined
        : {
            id: 10,
            slug: 'baan-somtum',
            name: 'บ้านส้มตำ',
            shopType: 'RETAIL_QUEUE',
            theme: { preset: 'vendora' },
            status: 'ACTIVE',
          },
    capabilities,
    permissions: [],
  };
}
