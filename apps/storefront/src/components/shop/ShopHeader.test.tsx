import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { allMessages } from '../../i18n/messages';
import { renderTh } from '../../test/render';
import { bkk, shopFixture } from '../../test/shop';
import { ShopHeader } from './ShopHeader';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

describe('ShopHeader', () => {
  it('header_longThaiName_truncatesWithoutPushingLanguageSwitcher', () => {
    renderTh(<ShopHeader shop={shopFixture()} now={bkk(1, '12:00')} dark={false} />);
    const name = screen.getByText('ร้านก๋วยเตี๋ยวเรือป้าแดงสูตรต้นตำรับอยุธยา');
    expect(name.className).toContain('line-clamp-2');
    expect(name.closest('a')?.className).toContain('min-w-0');
    expect(screen.getByRole('button', { name: 'English' }).className).toContain('shrink-0');
  });

  it('header_englishLocaleFallsBackToThaiName', () => {
    const en = (nameEn?: string) =>
      render(
        <NextIntlClientProvider locale="en" messages={allMessages.en} timeZone="Asia/Bangkok">
          <ShopHeader shop={shopFixture({ name: 'บ้านส้มตำ', nameEn })} now={bkk(1, '12:00')} dark={false} />
        </NextIntlClientProvider>,
      );
    const { unmount } = en(undefined);
    expect(screen.getByText('บ้านส้มตำ')).toBeTruthy();
    unmount();
    en('Baan Somtam');
    expect(screen.getByText('Baan Somtam')).toBeTruthy();
  });

  it.each([
    ['an open shop', shopFixture()],
    ['no shop (not found)', null],
  ])('header_%s_hasTheColourAndLanguageButtonsOfTheMainSite', async (_name, shop) => {
    renderTh(<ShopHeader shop={shop} now={bkk(1, '12:00')} dark={false} />);
    expect(screen.getByRole('button', { name: 'English' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'โทนสี: สว่าง' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(await screen.findByRole('button', { name: 'โทนสี: มืด' })).toBeTruthy();
    document.documentElement.classList.remove('dark');
  });

  it('header_logoOnlyFromHttpUrls', () => {
    const { container, unmount } = renderTh(
      <ShopHeader
        shop={shopFixture({ logoUrl: 'javascript:alert(1)' })}
        now={bkk(1, '12:00')}
        dark={false}
      />,
    );
    expect(container.querySelector('img')).toBeNull();
    unmount();
    const ok = renderTh(
      <ShopHeader
        shop={shopFixture({ logoUrl: 'https://res.cloudinary.com/x/l.png' })}
        now={bkk(1, '12:00')}
        dark={false}
      />,
    );
    expect(ok.container.querySelector('img')?.getAttribute('src')).toBe('https://res.cloudinary.com/x/l.png');
  });
});
