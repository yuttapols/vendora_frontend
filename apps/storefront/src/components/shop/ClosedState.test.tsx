import { screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { allMessages } from '../../i18n/messages';
import type { MenuResult } from '../../lib/menu';
import { renderTh } from '../../test/render';
import { bkk, shopFixture } from '../../test/shop';
import { ShopFrame } from './ShopFrame';
import { ShopHome } from './ShopHome';
import { ShopNotFound } from './ShopNotFound';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

describe('shop states', () => {
  it('suspended_showsOnlyClosedMessage_noHoursNoPayments', () => {
    const shop = shopFixture({
      isOpenNow: false,
      closedReason: 'SUSPENDED',
      hours: undefined,
      paymentMethods: undefined,
    });
    renderTh(
      <ShopFrame shop={shop} now={bkk(1, '12:00')} dark={false}>
        <ShopHome shop={shop} menu={null} now={bkk(1, '12:00')} />
      </ShopFrame>,
    );
    expect(screen.getByText('ปิดให้บริการชั่วคราว')).toBeTruthy();
    expect(screen.queryByText('เวลาเปิด-ปิด')).toBeNull();
    expect(screen.queryByText('ช่องทางชำระเงิน')).toBeNull();
    expect(screen.queryByText(/ระงับ/)).toBeNull();
    expect(screen.queryByRole('link', { name: 'เข้าสู่ระบบ' })).toBeNull();
  });

  it('open_showsHoursPaymentsAndMenuNotice', () => {
    const shop = shopFixture();
    const noMenu: MenuResult = { state: 'ok', menu: { locale: 'th', categories: [] } };
    renderTh(<ShopHome shop={shop} menu={noMenu} now={bkk(1, '12:00')} />);
    const today = screen.getByText('วันจันทร์').closest('li');
    expect(today?.getAttribute('aria-current')).toBe('date');
    expect(today?.textContent).toContain('09:00 – 20:00');
    expect(screen.getByText('วันศุกร์').closest('li')?.textContent).toContain('09:00 – 02:00 (วันถัดไป)');
    expect(screen.getByText('วันอาทิตย์').closest('li')?.textContent).toContain('ปิด');
    expect(screen.getByText('เงินสด')).toBeTruthy();
    expect(screen.queryByText('โอนเข้าบัญชีธนาคาร')).toBeNull();
    expect(screen.getByText('ร้านยังไม่มีเมนูให้ดู')).toBeTruthy();
  });

  it('notPublished_rendersNotFoundWithoutSuspendWording', () => {
    const { container } = renderTh(<ShopNotFound />);
    expect(screen.getByRole('heading', { name: 'ไม่พบร้านค้า' })).toBeTruthy();
    expect(container.textContent).not.toMatch(/ระงับ|suspend/i);
  });

  it('getShop_themeCssVarsEmbeddedInHtml', () => {
    const html = (theme?: { preset: string; primaryHex?: string }) =>
      renderToString(
        <NextIntlClientProvider locale="th" messages={allMessages.th} timeZone="Asia/Bangkok">
          <ShopFrame shop={shopFixture({ theme })} now={bkk(1, '12:00')} dark={false}>
            {null}
          </ShopFrame>
        </NextIntlClientProvider>,
      );
    expect(html({ preset: 'sunset' })).toContain('--primary:#C2410C');
    expect(html({ preset: 'not-a-preset' })).toContain('--primary:#2563EB');
    // a value that is not a hex colour can never reach the style attribute
    expect(html({ preset: 'sunset', primaryHex: 'red;background:url(x)' })).not.toContain('url(x)');
  });
});
