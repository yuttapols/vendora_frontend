import { describe, expect, it, vi } from 'vitest';
import { createRefresher, type LockLike } from './refresh';

// One lock queue shared by every "tab", like navigator.locks in a real browser.
function fakeLocks(): LockLike {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    request<T>(_name: string, callback: () => Promise<T>): Promise<T> {
      const run = tail.then(callback);
      tail = run.catch(() => undefined);
      return run;
    },
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('createRefresher', () => {
  it('concurrentCallers_shareOneRefresh', async () => {
    const doRefresh = vi.fn(async () => {
      await tick();
      return 'token';
    });
    const refresh = createRefresher(doRefresh, null);
    const results = await Promise.all([refresh(), refresh(), refresh(), refresh(), refresh()]);
    expect(doRefresh).toHaveBeenCalledTimes(1);
    expect(results).toEqual(['token', 'token', 'token', 'token', 'token']);
  });

  it('nextCallAfterSettling_refreshesAgain', async () => {
    const doRefresh = vi.fn(async () => 'token');
    const refresh = createRefresher(doRefresh, null);
    await refresh();
    await refresh();
    expect(doRefresh).toHaveBeenCalledTimes(2);
  });

  it('crossTab_serializedViaNavigatorLocks', async () => {
    // The browser keeps one rt cookie for all tabs; each refresh rotates it.
    let cookie = 'rt-1';
    const sent: string[] = [];
    let running = 0;
    let overlapped = false;
    const tabRefresh = async () => {
      running++;
      overlapped ||= running > 1;
      sent.push(cookie);
      await tick();
      cookie = `rt-${sent.length + 1}`;
      running--;
      return `access-${sent.length}`;
    };
    const locks = fakeLocks();
    const tabA = createRefresher(tabRefresh, locks);
    const tabB = createRefresher(tabRefresh, locks);
    const [a, b] = await Promise.all([tabA(), tabB()]);
    expect(overlapped).toBe(false);
    expect(sent).toEqual(['rt-1', 'rt-2']);
    expect([a, b]).toEqual(['access-1', 'access-2']);
  });
});
