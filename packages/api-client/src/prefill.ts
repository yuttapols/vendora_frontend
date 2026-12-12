/**
 * Carries a typed email or phone to the login page of the same tab ("you already have an account"). It is
 * personal data, so it never goes into the URL, and it is gone once read.
 */
const key = (scope: string) => `vendora.prefill.${scope}`;

function attempt<T>(action: () => T): T | null {
  try {
    return action();
  } catch {
    return null; // storage blocked: the person types it again
  }
}

/** `scope` is a shop's slug for its members, or 'owner' for the back office. */
export function rememberLogin(scope: string, value: string): void {
  attempt(() => sessionStorage.setItem(key(scope), value));
}

export function takeLogin(scope: string): string | null {
  return attempt(() => {
    const value = sessionStorage.getItem(key(scope));
    sessionStorage.removeItem(key(scope));
    return value;
  });
}
