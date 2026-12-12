'use client';

import { ApiError, createMessages } from '@vendora/api-client';
import { useEffect, useSyncExternalStore } from 'react';
import { browserApi, pageLocale } from './api';

/** Error, validation and success texts come from the backend (app_messages), as in the back office. */
const messages = createMessages(browserApi);
let version = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** msg() for the page's language; the component re-renders once the texts have loaded. */
export function useMsg(): typeof messages.msg {
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
  const locale = typeof document === 'undefined' ? 'th' : pageLocale();
  useEffect(() => {
    messages
      .loadMessages(locale)
      .catch(() => {}) // offline: msg() falls back to the key
      .finally(() => {
        version++;
        listeners.forEach((l) => l());
      });
  }, [locale]);
  return messages.msg;
}

export function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.displayMessage ? error.displayMessage : fallback;
}

const MESSAGE_KEY = /^[a-z]+(\.[A-Za-z0-9_]+)+$/;

/** A field error is either a message key (from Zod) or server text that is already translated. */
export function fieldText(m: (key: string) => string, value: string | undefined): string | null {
  if (!value) return null;
  return MESSAGE_KEY.test(value) ? m(value) : value;
}
