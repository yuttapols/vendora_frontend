import { fireEvent, screen, waitFor } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { renderTh } from '../../test/render';
import { CustomerResetForm } from './CustomerResetForm';

const session = vi.hoisted(() => ({ resetPassword: vi.fn() }));
vi.mock('../../lib/customer-session', () => ({ customerSession: () => session }));

const seenByRouter = vi.fn();
const original = history.replaceState;

/** Like Next's router: it wraps replaceState in its own effect, which runs after its children's effects. */
function FakeRouter({ children }: { children: ReactNode }) {
  useEffect(() => {
    history.replaceState = function (state, title, url) {
      seenByRouter(url);
      original.call(history, state, title, url);
    };
  }, []);
  return children;
}

beforeEach(() => {
  vi.resetAllMocks();
  location.href = 'http://localhost:3000/s/baan-somtam/reset-password?token=one-time';
});
afterEach(() => {
  history.replaceState = original;
});

it('reset_tokenLeavesTheUrlForTheRouterToo_andIsStillSent', async () => {
  renderTh(
    <FakeRouter>
      <CustomerResetForm slug="baan-somtam" />
    </FakeRouter>,
  );
  // otherwise the router puts its own copy, with the token, back on the next refresh
  await waitFor(() => expect(seenByRouter).toHaveBeenCalledWith('/s/baan-somtam/reset-password'));
  fireEvent.change(screen.getByLabelText('รหัสผ่านใหม่'), { target: { value: 'Changed2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'บันทึกรหัสผ่าน' }));
  await waitFor(() => expect(session.resetPassword).toHaveBeenCalledWith('one-time', 'Changed2026'));
});

it('reset_linkWithoutToken_offersANewOne', async () => {
  location.href = 'http://localhost:3000/s/baan-somtam/reset-password';
  renderTh(<CustomerResetForm slug="baan-somtam" />);
  expect(await screen.findByRole('link', { name: 'ขอลิงก์ใหม่' })).toBeTruthy();
});
