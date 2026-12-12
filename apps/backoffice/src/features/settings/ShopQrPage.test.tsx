import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@vendora/api-client';
import QRCode from 'qrcode';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as settingsApi from './api';
import { ShopQrPage } from './ShopQrPage';

vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  getPublicShop: vi.fn(),
}));

const LINK = `${location.origin}/s/baan-somtum`;

function renderAs(capabilities: string[] = ['QUEUE_ORDERING']) {
  authStore.setState({
    status: 'authenticated',
    accessToken: 't',
    me: meFixture('ADMIN_COMPANY', capabilities),
  });
  return renderRoute(<ShopQrPage />);
}

describe('ShopQrPage', () => {
  beforeEach(() => {
    vi.mocked(settingsApi.getPublicShop).mockResolvedValue({ slug: 'baan-somtum', name: 'บ้านส้มตำ' });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('theCodeHoldsTheLinkOfThisShop_andTheDownloadIsTheSamePicture', async () => {
    renderAs();
    const code = await screen.findByRole('img', { name: 'QR เข้าร้าน บ้านส้มตำ' });
    const expected = await QRCode.toDataURL(LINK, { width: 1200, margin: 4, errorCorrectionLevel: 'M' });
    expect(code.getAttribute('src')).toBe(expected);
    const download = screen.getByRole('link', { name: 'ดาวน์โหลดรูป' });
    expect(download.getAttribute('href')).toBe(expected);
    expect(download.getAttribute('download')).toBe('qr-baan-somtum.png');
    expect(screen.getByText(LINK)).toBeTruthy();
  });

  it('copy_putsTheLinkOnTheClipboard', async () => {
    const user = userEvent.setup();
    renderAs();
    await user.click(await screen.findByRole('button', { name: 'คัดลอกลิงก์' }));
    expect(await screen.findByText('คัดลอกลิงก์แล้ว')).toBeTruthy();
    expect(await navigator.clipboard.readText()).toBe(LINK);
  });

  it('copy_refusedByTheBrowser_saysSo', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'));
    renderAs();
    await user.click(await screen.findByRole('button', { name: 'คัดลอกลิงก์' }));
    expect(await screen.findByText(/คัดลอกไม่สำเร็จ/)).toBeTruthy();
  });

  it.each([
    ['QUEUE_ORDERING', 'สแกนเพื่อสั่งอาหาร', 'Scan to order'],
    // Customers of a table shop order with the code on their table (doc 03 §4).
    ['TABLE_ORDERING', 'สแกนเพื่อดูเมนู', 'Scan to see the menu'],
  ])('print_%s_signHasTheShopNameAndBothLanguages', async (capability, th, en) => {
    const print = vi.fn();
    vi.stubGlobal('print', print);
    renderAs([capability]);
    await userEvent.click(await screen.findByRole('button', { name: 'พิมพ์ป้าย QR' }));
    expect(print).toHaveBeenCalledOnce();
    const sheet = document.body.querySelector<HTMLElement>(':scope > .print-sheet')!;
    for (const text of ['บ้านส้มตำ', th, en]) expect(within(sheet).getByText(text)).toBeTruthy();
    expect(sheet.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png/);
  });

  it('shopNotOpen_stillGivesTheCode_butWarnsAndShowsTheWayToOpen', async () => {
    vi.mocked(settingsApi.getPublicShop).mockRejectedValue(
      new ApiError(404, 'ER-002-005', 'ไม่พบร้านค้า', null),
    );
    renderAs();
    expect(await screen.findByText('ร้านยังไม่เปิด')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'ตั้งค่าแล้วเปิดร้าน' }).getAttribute('href')).toBe('/onboarding');
    expect(await screen.findByRole('img', { name: 'QR เข้าร้าน บ้านส้มตำ' })).toBeTruthy();
  });

  it('shopOpen_orUnknown_doesNotWarn', async () => {
    vi.mocked(settingsApi.getPublicShop).mockRejectedValue(new TypeError('offline'));
    renderAs();
    await screen.findByRole('img', { name: 'QR เข้าร้าน บ้านส้มตำ' });
    await waitFor(() => expect(settingsApi.getPublicShop).toHaveBeenCalled());
    expect(screen.queryByText('ร้านยังไม่เปิด')).toBeNull();
  });
});
