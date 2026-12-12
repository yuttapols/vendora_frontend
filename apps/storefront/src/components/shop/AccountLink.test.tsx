import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderTh } from '../../test/render';
import { Popups } from '../Popups';
import { AccountLink } from './AccountLink';

const session = vi.hoisted(() => ({ logout: vi.fn(async () => {}) }));
vi.mock('../../lib/customer-session', () => {
  const state = { status: 'member', customer: { displayName: 'แนน' } };
  return {
    UNKNOWN: { status: 'unknown', customer: null },
    customerSession: () => ({
      ...session,
      subscribe: () => () => {},
      getState: () => state,
      restore: async () => {},
    }),
  };
});

async function askToLogout(answer: string) {
  renderTh(
    <>
      <AccountLink slug="my-shop" />
      <Popups />
    </>,
  );
  await waitFor(() => expect(screen.getByText(/แนน/)).toBeTruthy());
  await userEvent.click(screen.getByRole('button', { name: 'ออกจากระบบ' }));
  const ask = await screen.findByRole('alertdialog', { name: 'ออกจากระบบใช่ไหม' });
  expect(session.logout).not.toHaveBeenCalled();
  await userEvent.click(within(ask).getByRole('button', { name: answer }));
}

describe('AccountLink', () => {
  // Loaded on first use; on a busy machine that alone takes longer than a query waits.
  beforeAll(() => import('@vendora/ui/popup-host'));
  beforeEach(() => session.logout.mockClear());

  it('logout_cancelled_staysLoggedIn', async () => {
    await askToLogout('ยกเลิก');
    expect(session.logout).not.toHaveBeenCalled();
  });

  it('logout_confirmed_logsOut', async () => {
    await askToLogout('ออกจากระบบ');
    await waitFor(() => expect(session.logout).toHaveBeenCalledTimes(1));
  });

  it('logout_failed_isShown', async () => {
    session.logout.mockRejectedValueOnce(new TypeError('offline'));
    await askToLogout('ออกจากระบบ');
    expect((await screen.findByRole('alertdialog')).textContent).toContain('ทำรายการไม่สำเร็จ');
  });
});
