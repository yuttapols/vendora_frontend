/**
 * The one way to ask something, from anywhere: `if (await popup.confirm({ title }))`. Telling is toast's job.
 * A single PopupHost per app draws it. This file holds no UI, so a
 * page that rarely needs a popup can load the host later.
 */
export interface ConfirmOptions {
  title: string;
  body?: string;
  /** Name the action ("Log out"); the default is the host's general word. */
  confirmLabel?: string;
  /** Red button, for what cannot be undone or locks someone out. */
  danger?: boolean;
}

export interface Popup extends ConfirmOptions {
  id: number;
  close: (confirmed: boolean) => void;
}

let queue: readonly Popup[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

function set(next: readonly Popup[]) {
  queue = next;
  listeners.forEach((l) => l());
}

function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const id = ++lastId;
    const close = (confirmed: boolean) => {
      set(queue.filter((p) => p.id !== id));
      resolve(confirmed);
    };
    set([...queue, { ...options, id, close }]);
  });
}

export const popup = {
  /** True only when the person pressed the confirm button. */
  confirm,
  /** Answers every open popup with "no". */
  closeAll: () => queue.forEach((p) => p.close(false)),
};

/** For PopupHost: the popup to show now. */
export const popupQueue = {
  current: (): Popup | null => queue[0] ?? null,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};
