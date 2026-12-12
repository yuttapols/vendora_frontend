import { ApiError, createMessages } from '@vendora/api-client';
import type { Locale } from '@vendora/i18n';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { api } from './api';

/** Error/validation/success texts come from the backend (app_messages), cached by ETag. */
const messages = createMessages(api);
const version = createStore(() => ({ v: 0 }));

export async function loadMessages(locale: Locale): Promise<void> {
  try {
    await messages.loadMessages(locale);
  } catch {
    // offline: keep the cached set; msg() falls back to the key
  }
  version.setState((s) => ({ v: s.v + 1 }));
}

export const msg = messages.msg;

/** msg() that re-renders the component when a message set finishes loading. */
export function useMsg(): typeof messages.msg {
  useStore(version, (s) => s.v);
  return messages.msg;
}

/** Text for a failed call: the server's displayMessage when there is one. */
export function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.displayMessage ? error.displayMessage : fallback;
}

const MESSAGE_KEY = /^[a-z]+(\.[A-Za-z0-9_]+)+$/;

/** A field error is either a message key (from Zod) or server text that is already translated. */
export function fieldText(m: (key: string) => string, value: string | undefined): string | null {
  if (!value) return null;
  return MESSAGE_KEY.test(value) ? m(value) : value;
}
