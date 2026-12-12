import { takeUrlToken } from '@vendora/api-client';
import { useState } from 'react';

/** Reads ?token= once and strips it from the address bar (history, screenshots, Referer). */
export function useUrlToken(): string | null {
  const [token] = useState(() => {
    const value = takeUrlToken();
    return value && value.length <= 200 ? value : null;
  });
  return token;
}
