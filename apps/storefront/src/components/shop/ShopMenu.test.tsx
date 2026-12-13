import type { Menu } from '@vendora/api-client';
import { render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { allMessages } from '../../i18n/messages';
import { menuFixture } from '../../test/menu';
import { renderTh } from '../../test/render';
import { bkk, shopFixture } from '../../test/shop';
import { ShopHome } from './ShopHome';
import { ShopMenu } from './ShopMenu';

const row = (name: string) => screen.getByRole('button', { name: new RegExp(name) });
const detail = (id: number) => document.getElementById(`product-${id}`) as HTMLElement;

describe('ShopMenu', () => {
  it('categories_inOrder_withJumpLinks', () => {
    renderTh(<ShopMenu menu={menuFixture()} locale="th" />);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(['กาแฟ', 'เบเกอรี่']);
    const nav = screen.getByRole('navigation', { name: 'หมวดหมู่' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['กาแฟ', '#category-1'],
      ['เบเกอรี่', '#category-2'],
    ]);
    expect(document.getElementById('category-1')).toBeTruthy();
  });

  it('product_nameDescriptionPrice_andThe400Thumbnail', () => {
    renderTh(<ShopMenu menu={menuFixture()} locale="th" />);
    const latte = row('ลาเต้เย็น');
    expect(latte.textContent).toContain('นมสดกับเอสเปรสโซ');
    expect(latte.textContent).toContain('฿65');
    expect(latte.querySelector('img')?.getAttribute('src')).toContain('/t_product_400/');
    // no picture: a placeholder, not a broken <img>
    expect(row('อเมริกาโน่').querySelector('img')).toBeNull();
    expect(row('อเมริกาโน่').textContent).toContain('฿50.50');
  });

  it('soldOut_saysOnlyHmd_andIsGrey_Q4_BR_S8', () => {
    renderTh(<ShopMenu menu={menuFixture()} locale="th" />);
    const americano = row('อเมริกาโน่');
    expect(americano.textContent).toContain('หมด');
    expect(americano.textContent).not.toMatch(/เหลือ|\d+ ชิ้น/);
    expect(americano.getAttribute('data-orderable')).toBe('false');
    expect(row('ลาเต้เย็น').getAttribute('data-orderable')).toBe('true');
    expect(row('ลาเต้เย็น').textContent).not.toContain('หมด');
  });

  it('switchedOff_isShownGreyAsNotAvailable_Q2', () => {
    renderTh(<ShopMenu menu={menuFixture()} locale="th" />);
    const croissant = row('ครัวซองต์');
    expect(croissant.textContent).toContain('ไม่พร้อมจำหน่าย');
    expect(croissant.textContent).not.toContain('หมด');
    expect(croissant.getAttribute('data-orderable')).toBe('false');
  });

  it('detail_opensFromTheRow_andShowsOptions_unavailableOnesGrey_BR_P4', () => {
    renderTh(<ShopMenu menu={menuFixture()} locale="th" />);
    expect(row('ลาเต้เย็น').getAttribute('popovertarget')).toBe('product-101');
    const sheet = detail(101);
    expect(sheet.getAttribute('popover')).toBe('auto');
    expect(within(sheet).getByRole('heading', { name: 'ลาเต้เย็น' })).toBeTruthy();
    expect(sheet.querySelector('img')?.getAttribute('src')).toContain('/t_product_1200/');
    expect(within(sheet).getByText('ความหวาน')).toBeTruthy();
    expect(within(sheet).getByText('เลือก 1')).toBeTruthy();
    expect(within(sheet).getByText('ไม่บังคับ · เลือกได้ไม่เกิน 2')).toBeTruthy();
    const off = within(sheet).getByText('หวานมาก').closest('li');
    expect(off?.getAttribute('aria-disabled')).toBe('true');
    expect(off?.textContent).toContain('หมด');
    expect(within(sheet).getByText('วิปครีม').closest('li')?.textContent).toContain('+฿10');
    // read only in this iteration: there is no way to order yet
    expect(within(sheet).queryByRole('button', { name: /สั่ง|ตะกร้า/ })).toBeNull();
    const close = within(sheet).getByRole('button', { name: 'ปิด' });
    expect(close.getAttribute('popovertargetaction')).toBe('hide');
  });

  it('productWithoutOptions_hasNoOptionSection', () => {
    renderTh(<ShopMenu menu={menuFixture()} locale="th" />);
    expect(detail(102).querySelector('ul')).toBeNull();
  });

  it('textFromTheShop_isText_neverHtml', () => {
    const menu = menuFixture();
    const hostile = '<img src=x onerror="alert(1)">';
    menu.categories[0]!.products[0] = {
      ...menu.categories[0]!.products[0]!,
      name: hostile,
      description: hostile,
      thumbnailUrl: 'javascript:alert(1)',
      imageUrl: 'http://res.cloudinary.com/x',
    };
    const { container } = renderTh(<ShopMenu menu={menu} locale="th" />);
    expect(container.querySelector('img[src="x"]')).toBeNull();
    expect(screen.getAllByText(hostile).length).toBeGreaterThan(0);
    // not https: no image at all
    expect(container.querySelector('img[src^="javascript"], img[src^="http:"]')).toBeNull();
  });

  it('emptyCategoriesAreHidden_andAnEmptyMenuSaysSo_Q3', () => {
    const empty: Menu = { locale: 'th', categories: [{ id: 5, name: 'ว่าง', products: [] }] };
    renderTh(<ShopMenu menu={empty} locale="th" />);
    expect(screen.queryByText('ว่าง')).toBeNull();
    expect(screen.getByText('ร้านยังไม่มีเมนูให้ดู')).toBeTruthy();
  });

  it('english_pageTextInEnglish_namesAsTheServerSentThem', () => {
    const menu = menuFixture();
    menu.locale = 'en';
    menu.categories[0]!.name = 'Coffee';
    menu.categories[0]!.products[0]!.name = 'Iced latte';
    // no English name: the server already fell back to Thai (BR-P1)
    render(
      <NextIntlClientProvider locale="en" messages={allMessages.en} timeZone="Asia/Bangkok">
        <ShopMenu menu={menu} locale="en" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole('navigation', { name: 'Categories' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Coffee' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Iced latte/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /ครัวซองต์/ }).textContent).toContain('Not available');
    expect(screen.getByRole('button', { name: /อเมริกาโน่/ }).textContent).toContain('Sold out');
    expect(within(detail(101)).getByText('Choose 1')).toBeTruthy();
  });
});

describe('ShopHome with the menu', () => {
  const now = bkk(1, '12:00');

  it('menu_replacesTheComingSoonNotice_hoursStayNextToIt', () => {
    renderTh(<ShopHome shop={shopFixture()} menu={{ state: 'ok', menu: menuFixture() }} now={now} />);
    expect(screen.getByRole('heading', { level: 2, name: 'กาแฟ' })).toBeTruthy();
    expect(screen.queryByText('เมนูกำลังมาเร็ว ๆ นี้')).toBeNull();
    expect(screen.getByText('เวลาเปิด-ปิด')).toBeTruthy();
  });

  it('suspendedWhileLoadingTheMenu_showsOnlyTheClosedMessage_Q1', () => {
    renderTh(<ShopHome shop={shopFixture()} menu={{ state: 'suspended' }} now={now} />);
    expect(screen.getByText('ปิดให้บริการชั่วคราว')).toBeTruthy();
    expect(screen.queryByText('เวลาเปิด-ปิด')).toBeNull();
  });

  it('menuFailedToLoad_saysTryAgain_andKeepsTheRestOfThePage', () => {
    renderTh(<ShopHome shop={shopFixture()} menu={{ state: 'unavailable' }} now={now} />);
    expect(screen.getByText('โหลดเมนูไม่สำเร็จ')).toBeTruthy();
    expect(screen.getByText('เวลาเปิด-ปิด')).toBeTruthy();
  });
});
