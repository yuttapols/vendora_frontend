import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { LocationProbe, renderRoute } from '../../test/render';
import * as consoleApi from './api';
import { ShopsPage } from './ShopsPage';

vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  listCompanies: vi.fn(),
  createCompany: vi.fn(),
}));

const ROWS = [
  {
    id: 7,
    slug: 'vendora-coffee',
    name: 'Vendora Coffee',
    shopType: 'RETAIL_QUEUE',
    status: 'ACTIVE',
    published: true,
    ownerEmail: 'owner@coffee.test',
    createdAt: '2026-11-20T03:00:00Z',
  },
];

function renderAt(at: string) {
  return renderRoute(
    <>
      <ShopsPage />
      <LocationProbe />
    </>,
    { path: '/console/shops', at },
  );
}

describe('ShopsPage', () => {
  beforeEach(() => {
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('SUPER_ADMIN') });
    vi.mocked(consoleApi.listCompanies).mockResolvedValue({ items: ROWS, page: 0, size: 20, totalItems: 45 });
  });

  it('shops_filtersSyncToUrl', async () => {
    const user = userEvent.setup();
    // a tampered URL: the bad shopType is dropped, never sent
    renderAt('/console/shops?status=SUSPENDED&shopType=DROP%20TABLE&page=1');
    await screen.findByText('Vendora Coffee');
    expect(consoleApi.listCompanies).toHaveBeenLastCalledWith({ status: 'SUSPENDED', page: 1 });
    expect((screen.getByLabelText('สถานะ') as HTMLSelectElement).value).toBe('SUSPENDED');

    fireEvent.change(screen.getByLabelText('ประเภท'), { target: { value: 'DINE_IN_TABLE' } });
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/console/shops?status=SUSPENDED&shopType=DINE_IN_TABLE',
      ),
    );
    expect(consoleApi.listCompanies).toHaveBeenLastCalledWith({
      status: 'SUSPENDED',
      shopType: 'DINE_IN_TABLE',
      page: 0,
    });

    await user.type(screen.getByRole('searchbox', { name: 'ค้นหาร้าน' }), 'coffee{Enter}');
    await waitFor(() => expect(screen.getByTestId('where').textContent).toContain('q=coffee'));

    await user.click(screen.getByRole('button', { name: 'ถัดไป' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toContain('page=1'));
    expect(consoleApi.listCompanies).toHaveBeenLastCalledWith({
      q: 'coffee',
      status: 'SUSPENDED',
      shopType: 'DINE_IN_TABLE',
      page: 1,
    });
    expect(screen.getByText('หน้า 2 จาก 3')).toBeTruthy();
    const link = within(screen.getByRole('table')).getByRole('link', { name: 'Vendora Coffee' });
    expect(link.getAttribute('href')).toBe('/console/shops/7');
  });
});
