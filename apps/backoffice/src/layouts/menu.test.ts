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
    // Iteration 2+ menus are visible but disabled, so the shop sees the real layout
    for (const key of ['orders', 'payments', 'catalog', 'stock', 'reports', 'customers']) {
      expect(find(menu, key)?.disabled).toBe(true);
    }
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
    expect(employee.map((g) => g.key)).toEqual(['overview', 'sales']);
  });

  it('trail_isTheDeepestMenuPath', () => {
    const menu = buildMenu(meFixture('ADMIN_COMPANY'));
    expect(trailOf(menu, '/settings/theme').map((i) => i.key)).toEqual(['settings', 'settingsTheme']);
    expect(trailOf(menu, '/').map((i) => i.key)).toEqual(['dashboard']);
    expect(trailOf(menu, '/nope')).toEqual([]);
    const console = buildMenu(meFixture('SUPER_ADMIN'));
    expect(trailOf(console, '/console/shops/5').map((i) => i.key)).toEqual(['consoleShops']);
  });
});
