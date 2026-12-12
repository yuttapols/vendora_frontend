import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/render';
import * as stockApi from '../stock/api';
import { OrderingSettings } from './OrderingSettings';

vi.mock('../stock/api', () => ({ getOrderingSettings: vi.fn(), putOrderingSettings: vi.fn() }));

describe('OrderingSettings', () => {
  afterEach(() => vi.clearAllMocks());

  it('switch_letsEmployeesAdjustStock', async () => {
    vi.mocked(stockApi.getOrderingSettings).mockResolvedValue({ employeeCanAdjustStock: false });
    vi.mocked(stockApi.putOrderingSettings).mockResolvedValue({ employeeCanAdjustStock: true });
    const user = userEvent.setup();
    renderRoute(<OrderingSettings />);
    expect(await screen.findByText('พนักงานดูสต็อกได้อย่างเดียว')).toBeTruthy();
    await user.click(screen.getByRole('switch', { name: 'พนักงานปรับสต็อกได้' }));
    await waitFor(() =>
      expect(vi.mocked(stockApi.putOrderingSettings).mock.calls[0]?.[0]).toEqual({
        employeeCanAdjustStock: true,
      }),
    );
  });
});
