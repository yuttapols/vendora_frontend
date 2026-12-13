import { describe, expect, it } from 'vitest';
import { meFixture } from '../test/fixtures';
import { buildMenu, groupMenu, trailOf, type MenuItem } from './menu';

const keys = (items: MenuItem[]) => items.map((i) => i.key);
const find = (items: MenuItem[], key: string) => items.find((i) => i.key === key);

describe('buildMenu', () => {
  it('menu_retailAdmin_hasQueueBoardNotTableBoard', () => {
    const menu = buildMenu(meFixture('ADMIN_COMPANY', ['QUEUE_ORDERING', 'STOCK']));
    expect(keys(menu)).toContain('queueBoard');
    expect(keys(menu)).not.toContain('tableBoard');
    expect(keys(menu)).not.toContain('tables');
    expect(find(menu, 'queueBoard')?.disabled).toBe(true);
    expect(find(menu, 'dashboard')?.disabled).toBeFalsy();
    expect(keys(menu)).toEqual(expect.arrayContaining(['settings', 'staff']));
  });

  it('menu_dineInAdmin_hasTableBoardAndTables', () => {
    const menu = buildMenu(meFixture('ADMIN_COMPANY', ['TABLE_ORDERING', 'STOCK']));
    expect(keys(menu)).toEqual(expect.arrayContaining(['tableBoard', 'tables']));
    expect(keys(menu)).not.toContain('queueBoard');
    expect(find(menu, 'tables')?.disabled).toBe(true);
    // Later iterations' menus are visible but disabled, so the shop sees the real layout
    for (const key of ['orders', 'payments', 'reports', 'customers']) {
      expect(find(menu, key)?.disabled).toBe(true);
    }
    // Iteration 2: catalog and stock are real pages
    expect(find(menu, 'catalog')?.to).toBe('/catalog');
    expect(find(menu, 'stock')?.to).toBe('/stock');
    expect(find(menu, 'settings')?.children?.map((c) => c.key)).toContain('settingsOrdering');
  });

  it('menu_employee_seesCatalogAndStock_butNoEditingPages', () => {
    const menu = buildMenu(meFixture('EMPLOYEE', ['QUEUE_ORDERING', 'STOCK']));
    expect(find(menu, 'catalog')?.children?.map((c) => c.to)).toEqual(['/catalog', '/catalog/categories']);
    expect(find(menu, 'stock')?.children?.map((c) => c.to)).toEqual(['/stock', '/stock/history']);
    expect(keys(buildMenu(meFixture('EMPLOYEE', [])))).not.toContain('stock');
  });

  it('menu_employee_hasNoSettingsOrStaff', () => {
    const menu = buildMenu(meFixture('EMPLOYEE', ['QUEUE_ORDERING']));
    expect(keys(menu)).toContain('dashboard');
    expect(keys(menu)).not.toContain('settings');
    expect(keys(menu)).not.toContain('staff');
  });

  it('menu_superAdmin_hasOnlyConsole', () => {
    const menu = buildMenu(meFixture('SUPER_ADMIN', ['QUEUE_ORDERING', 'TABLE_ORDERING']));
    expect(keys(menu)).toEqual([
      'consoleDashboard',
      'consoleShops',
      'consoleUsers',
      'consoleAudit',
      'consoleSystem',
    ]);
    expect(menu.every((i) => i.to?.startsWith('/console'))).toBe(true);
  });

  it('groups_followTheBrief_andEmptyOnesAreLeftOut', () => {
    const admin = groupMenu(buildMenu(meFixture('ADMIN_COMPANY', ['QUEUE_ORDERING'])));
    expect(admin.map((g) => g.key)).toEqual(['overview', 'sales', 'shop']);
    const employee = groupMenu(buildMenu(meFixture('EMPLOYEE', [])));
    expect(employee.map((g) => g.key)).toEqual(['overview', 'sales', 'shop']);
  });

  it('trail_isTheDeepestMenuPath', () => {
    const menu = buildMenu(meFixture('ADMIN_COMPANY'));
    expect(trailOf(menu, '/settings/theme').map((i) => i.key)).toEqual(['settings', 'settingsTheme']);
    expect(trailOf(menu, '/').map((i) => i.key)).toEqual(['dashboard']);
    expect(trailOf(menu, '/nope')).toEqual([]);
    expect(trailOf(menu, '/catalog/categories').map((i) => i.key)).toEqual(['catalog', 'catalogCategories']);
    expect(
      trailOf(buildMenu(meFixture('ADMIN_COMPANY', ['STOCK'])), '/stock/history').map((i) => i.key),
    ).toEqual(['stock', 'stockHistory']);
    expect(trailOf(menu, '/catalog/products/7').map((i) => i.key)).toEqual(['catalog']);
    const console = buildMenu(meFixture('SUPER_ADMIN'));
    expect(trailOf(console, '/console/shops/5').map((i) => i.key)).toEqual(['consoleShops']);
  });
});
