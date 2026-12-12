export interface LockLike {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

function browserLocks(): LockLike | null {
  if (typeof navigator === 'undefined' || !navigator.locks) {
    return null;
  }
  return { request: (name, callback) => navigator.locks.request(name, () => callback()) };
}

/**
 * One refresh at a time. Callers in the same tab share the running promise; tabs queue on a Web Lock,
 * so the next tab refreshes with the cookie the previous one just rotated instead of replaying the old one.
 */
export function createRefresher(
  doRefresh: () => Promise<string | null>,
  locks: LockLike | null = browserLocks(),
): () => Promise<string | null> {
  let inFlight: Promise<string | null> | null = null;
  return () => {
    inFlight ??= (locks ? locks.request('vendora-refresh', doRefresh) : doRefresh()).finally(() => {
      inFlight = null;
    });
    return inFlight;
  };
}
