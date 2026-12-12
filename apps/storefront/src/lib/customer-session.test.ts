import { beforeEach, describe, expect, it } from 'vitest';
import { createCustomerSession } from './customer-session';

const customer = { id: 5, displayName: 'มายด์', pointsBalance: 0 };
const ok = (data: unknown) => Response.json({ status: 'C', data });
const unauthorized = () => Response.json({ status: 'E', errorCode: '401' }, { status: 401 });

function sessionWith(answer: (path: string, request: Request) => Response) {
  const calls: { path: string; auth: string | null }[] = [];
  const session = createCustomerSession('baan-somtam', async (request) => {
    const path = new URL(request.url).pathname.replace('/api/v1/customer/shops/baan-somtam', '');
    calls.push({ path, auth: request.headers.get('Authorization') });
    return answer(path, request);
  });
  return { session, calls };
}

describe('customer session', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('restore_firstVisitIsGuestWithoutCallingTheApi', async () => {
    const { session, calls } = sessionWith(unauthorized);
    await session.restore();
    expect(session.getState()).toEqual({ status: 'guest', customer: null });
    expect(calls).toEqual([]);
  });

  it('login_keepsTokenInMemoryOnly_nextVisitRestores', async () => {
    const answer = () => ok({ accessToken: 'secret-token', expiresIn: 900, customer });
    const { session } = sessionWith(answer);
    await session.login({ identifier: '0812345678', password: 'pass1234' });
    expect(session.getState()).toEqual({ status: 'member', customer });
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('secret-token');

    const next = sessionWith(answer);
    await next.session.restore();
    expect(next.calls.map((c) => c.path)).toEqual(['/refresh']);
    expect(next.session.getState().status).toBe('member');
  });

  it('restore_expiredCookieBecomesGuestAndStopsAsking', async () => {
    const first = sessionWith(() => ok({ accessToken: 't', customer }));
    await first.session.login({ identifier: 'a@b.co', password: 'x' });
    const { session, calls } = sessionWith(unauthorized);
    await session.restore();
    expect(session.getState().status).toBe('guest');
    const again = sessionWith(unauthorized);
    await again.session.restore();
    expect(calls).toHaveLength(1);
    expect(again.calls).toHaveLength(0);
  });

  it('logout_sendsTheTokenAndForgetsTheCustomer', async () => {
    const { session, calls } = sessionWith(() => ok({ accessToken: 'tok', customer }));
    await session.login({ identifier: 'a@b.co', password: 'x' });
    await session.logout();
    expect(calls.at(-1)).toEqual({ path: '/logout', auth: 'Bearer tok' });
    expect(session.getState()).toEqual({ status: 'guest', customer: null });
  });
});
