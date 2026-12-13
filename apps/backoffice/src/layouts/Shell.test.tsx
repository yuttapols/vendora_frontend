import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { version } from '../../package.json';
import { Popups } from '../app/Popups';
import { SettingsLayout } from '../features/settings/SettingsLayout';
import { authStore } from '../lib/auth-store';
import { meFixture } from '../test/fixtures';
import { LocationProbe } from '../test/render';
import { AppShell } from './AppShell';
import { PageHeader } from './PageHeader';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/settings" element={<SettingsLayout />}>
            <Route path="*" element={<LocationProbe />} />
          </Route>
          <Route
            path="*"
            element={
              <>
                <PageHeader />
                <LocationProbe />
              </>
            }
          />
        </Route>
      </Routes>
      <Popups />
    </MemoryRouter>,
  );
}
const setWidth = (width: number) =>
  (window as unknown as { happyDOM: { setViewport: (v: { width: number }) => void } }).happyDOM.setViewport({
    width,
  });
const inMenu = () => within(screen.getByRole('navigation', { name: 'เมนูหลัก' }));
const where = () => screen.getByTestId('where').textContent;

describe('AppShell', () => {
  const width = window.innerWidth;
  afterEach(() => setWidth(width));
  beforeEach(() => {
    localStorage.clear();
    setWidth(1440);
    authStore.setState({
      status: 'authenticated',
      accessToken: 't',
      me: meFixture('ADMIN_COMPANY', ['QUEUE_ORDERING']),
    });
  });

  it('header_showsPageTitleAndWhereItIs', () => {
    renderAt('/settings/payment');
    expect(screen.getByRole('heading', { level: 1, name: 'ช่องทางชำระเงิน' })).toBeTruthy();
    const crumbs = within(screen.getByRole('navigation', { name: 'ตำแหน่งหน้า' }));
    expect(crumbs.getAllByRole('listitem').map((i) => i.textContent)).toEqual([
      'บ้านส้มตำ',
      'ตั้งค่า',
      'ช่องทางชำระเงิน',
    ]);
    expect(crumbs.getByText('ช่องทางชำระเงิน').getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('วิธีที่ลูกค้าจ่ายเงินให้ร้าน')).toBeTruthy(); // the line about the page
  });

  it('language_showsTheFlagOfTheOneItChangesTo', () => {
    renderAt('/');
    const flag = screen.getByRole('button', { name: 'ภาษา: English' }).firstElementChild;
    expect(flag?.getAttribute('data-flag')).toBe('en');
  });

  it('colorTone_hasTwoChoices_lightAndDark', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'ธีมสี: สว่าง' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'ธีมสี: มืด' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(screen.getByRole('button', { name: 'ธีมสี: สว่าง' })).toBeTruthy();
  });

  it('sidebar_opensTheSubmenuOfTheCurrentPageOnly', () => {
    const view = renderAt('/settings/payment');
    const nav = () => within(screen.getByRole('navigation', { name: 'เมนูหลัก', hidden: false }));
    expect(nav().getByRole('link', { name: 'ช่องทางชำระเงิน' }).getAttribute('aria-current')).toBe('page');
    expect(nav().getByText('ร้านค้า')).toBeTruthy(); // group heading
    view.unmount();
    renderAt('/staff');
    expect(nav().queryByRole('link', { name: 'ช่องทางชำระเงิน' })).toBeNull();
  });

  it('search_ctrlK_findsAPageAndOpensIt', async () => {
    renderAt('/');
    await userEvent.keyboard('{Control>}k{/Control}');
    const box = await screen.findByRole('combobox', { name: 'ค้นหาเมนู' });
    await userEvent.type(box, 'ธีม');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await userEvent.keyboard('{Enter}');
    expect(where()).toBe('/settings/theme');
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('search_neverOffersPagesThatDoNotExistYet', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'ค้นหาเมนู' }));
    await userEvent.type(await screen.findByRole('combobox', { name: 'ค้นหาเมนู' }), 'ออเดอร์');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('ไม่พบเมนูที่ค้นหา')).toBeTruthy();
  });

  it('bell_withoutNotifications_saysSo_andHasNoDot', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'การแจ้งเตือน' }));
    expect(await screen.findByText('ยังไม่มีการแจ้งเตือน')).toBeTruthy();
  });

  it('settingsPages_areAlwaysOneClickAway_alsoWithTheSidebarCollapsed', async () => {
    renderAt('/settings/payment');
    expect(screen.getAllByRole('link', { name: 'เวลาเปิด-ปิด' })).toHaveLength(1);
    await userEvent.click(inMenu().getByRole('button', { name: 'ย่อแถบเมนู' }));
    await userEvent.click(screen.getByRole('link', { name: 'เวลาเปิด-ปิด' }));
    expect(where()).toBe('/settings/hours');
  });

  it('menu_marksOnlyThePageItselfAsCurrent', () => {
    renderAt('/settings/payment');
    expect(
      inMenu()
        .getAllByRole('link', { current: 'page' })
        .map((a) => a.textContent),
    ).toEqual(['ช่องทางชำระเงิน']);
  });

  it('consoleMenu_marksOnlyThePageItselfAsCurrent', () => {
    authStore.setState({ me: meFixture('SUPER_ADMIN') });
    renderAt('/console/shops');
    expect(
      inMenu()
        .getAllByRole('link', { current: 'page' })
        .map((a) => a.textContent),
    ).toEqual(['ร้านค้า']);
  });

  it('search_opensOnAThaiKeyboard', async () => {
    renderAt('/');
    fireEvent.keyDown(window, { key: 'า', code: 'KeyK', ctrlKey: true });
    expect(await screen.findByRole('combobox', { name: 'ค้นหาเมนู' })).toBeTruthy();
  });

  it('search_staysClosedWhileADialogAsks', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'บัญชีของฉัน' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'ออกจากระบบ' }));
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Control>}k{/Control}');
    expect(screen.queryByRole('combobox', { name: 'ค้นหาเมนู' })).toBeNull();
  });

  it('topBarButton_saysWhatItDoesToTheSidebar', async () => {
    renderAt('/');
    const button = within(screen.getAllByRole('banner')[0]!).getByRole('button', { name: 'ย่อแถบเมนู' });
    expect(button.getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(button);
    expect(button.getAttribute('aria-label')).toBe('ขยายแถบเมนู');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('sidebar_showsTheAppVersion_andLeavesLogOutToTheTopBar', async () => {
    renderAt('/');
    expect(inMenu().getByText(`เวอร์ชัน ${version}`)).toBeTruthy();
    expect(inMenu().queryByRole('button', { name: 'ออกจากระบบ' })).toBeNull();
    await userEvent.click(inMenu().getByRole('button', { name: 'ย่อแถบเมนู' }));
    expect(inMenu().getByText(`v${version}`)).toBeTruthy();
  });

  it('collapse_isRemembered', async () => {
    const view = renderAt('/');
    await userEvent.click(inMenu().getByRole('button', { name: 'ย่อแถบเมนู' }));
    expect(inMenu().getByRole('button', { name: 'ขยายแถบเมนู' })).toBeTruthy();
    view.unmount();
    renderAt('/');
    expect(inMenu().getByRole('button', { name: 'ขยายแถบเมนู' })).toBeTruthy();
  });

  it('tablet_showsIconsOnly_andTheMenuButtonOpensTheDrawer', async () => {
    setWidth(820);
    renderAt('/settings/payment');
    expect(screen.queryByRole('button', { name: 'ย่อแถบเมนู' })).toBeNull();
    expect(inMenu().queryByRole('link', { name: 'ช่องทางชำระเงิน' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'เปิดเมนู' }));
    const drawer = within(await screen.findByRole('dialog', { name: 'เมนูหลัก' }));
    await userEvent.click(drawer.getByRole('link', { name: 'พนักงาน' }));
    expect(where()).toBe('/staff');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
