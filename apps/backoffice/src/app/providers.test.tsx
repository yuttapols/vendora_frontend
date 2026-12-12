import { useQuery } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { authStore } from '../lib/auth-store';
import { meFixture } from '../test/fixtures';
import { Providers } from './providers';

vi.mock('../lib/messages', () => ({ loadMessages: vi.fn(async () => {}) }));

const userWithId = (id: number) => {
  const me = meFixture('ADMIN_COMPANY');
  return { ...me, user: { ...me.user, id } };
};

/** Stands for any settings page: what it shows first comes from the cache. */
function ShopData({ load }: { load: () => Promise<string> }) {
  const { data } = useQuery({ queryKey: ['settings', 'payment'], queryFn: load });
  return <p data-testid="data">{data ?? 'loading'}</p>;
}

describe('Providers', () => {
  it('nextUserInTheSameTab_neverSeesThePreviousShopsData', async () => {
    const page = (load: (() => Promise<string>) | null) => (
      <Providers>{load ? <ShopData load={load} /> : null}</Providers>
    );
    authStore.setState({ status: 'authenticated', accessToken: 'a', me: userWithId(1) });
    const view = render(page(async () => 'PromptPay of shop A'));
    expect(await screen.findByText('PromptPay of shop A')).toBeTruthy();

    view.rerender(page(null));
    act(() => authStore.getState().expire());
    act(() => authStore.setState({ status: 'authenticated', accessToken: 'b', me: userWithId(2) }));
    view.rerender(page(() => new Promise(() => {})));
    expect(screen.getByTestId('data').textContent).toBe('loading');
  });

  it('sameUser_keepsTheCacheWhenTheirProfileChanges', async () => {
    const load = vi.fn(async () => 'mine');
    authStore.setState({ status: 'authenticated', accessToken: 'a', me: userWithId(1) });
    const page = (shown: boolean) => <Providers>{shown ? <ShopData load={load} /> : null}</Providers>;
    const view = render(page(true));
    await screen.findByText('mine');
    view.rerender(page(false));
    act(() => authStore.setState({ me: userWithId(1) }));
    view.rerender(page(true));
    expect(screen.getByTestId('data').textContent).toBe('mine');
    expect(load).toHaveBeenCalledTimes(1);
  });

  // The brief fixes one look for every back office; the shop colour is for the shop page.
  it('shopTheme_doesNotRecolourTheBackOffice', () => {
    const me = userWithId(1);
    render(<Providers>{null}</Providers>);
    act(() =>
      authStore.setState({
        status: 'authenticated',
        me: { ...me, company: { ...me.company, theme: { preset: 'sunset' } } },
      }),
    );
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe('');
  });
});
