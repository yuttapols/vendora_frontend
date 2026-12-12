import type { ReactNode } from 'react';
import type { NoticeTone } from './notice';

export interface ToastOptions {
  title?: string;
  icon?: ReactNode;
}
export interface ToastRequest extends ToastOptions {
  tone: NoticeTone;
  text: string;
}
interface ToastHost {
  show: (request: ToastRequest) => void;
  clear: () => void;
}

let host: ToastHost | null = null;
let queue: readonly ToastRequest[] = [];
const listeners = new Set<() => void>();

function set(next: readonly ToastRequest[]) {
  queue = next;
  listeners.forEach((listener) => listener());
}

const show =
  (tone: NoticeTone) =>
  (text: string, options: ToastOptions = {}) => {
    const request = { tone, text, ...options };
    if (host) host.show(request);
    else set([...queue, request]);
  };

/**
 * The one way to tell something, from anywhere: toast.success(msg('success.saved')), toast.error(text) …
 * What is wrong with one field stays under that field; a question is popup.confirm. This file draws nothing,
 * so a page that rarely needs a toast can load the Toaster with the first one.
 */
export const toast = {
  success: show('success'),
  info: show('info'),
  warning: show('warning'),
  error: show('danger'),
  /** Before trying again, so an old error does not outlive a success. */
  clear: () => {
    set([]);
    host?.clear();
  },
};

/** For the Toaster, and for a page that loads it late. */
export const toastQueue = {
  waiting: () => queue.length > 0,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  connect(next: ToastHost) {
    host = next;
    queue.forEach((request) => next.show(request));
    set([]);
    return () => {
      if (host === next) host = null;
    };
  },
};

/** For dialogs: pressing a toast is not pressing outside the dialog. */
export function ignoreToasts(event: { target: EventTarget | null; preventDefault: () => void }) {
  if ((event.target as Element | null)?.closest?.('[data-sonner-toaster]')) event.preventDefault();
}
