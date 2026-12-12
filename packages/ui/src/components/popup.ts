/**
 * The one way to show a popup, from anywhere: `popup.error(text)`, `popup.warning(text)` and
 * `if (await popup.confirm({ title }))`. A single PopupHost per app draws them. This file holds no UI, so a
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

export interface Popup extends Partial<ConfirmOptions> {
  id: number;
  kind: 'confirm' | 'warning' | 'error';
  close: (confirmed: boolean) => void;
}

let queue: readonly Popup[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

function set(next: readonly Popup[]) {
  queue = next;
  listeners.forEach((l) => l());
}

function show(kind: Popup['kind'], options: Partial<ConfirmOptions>): Promise<boolean> {
  return new Promise((resolve) => {
    const id = ++lastId;
    const close = (confirmed: boolean) => {
      set(queue.filter((p) => p.id !== id));
      resolve(confirmed);
    };
    set([...queue, { ...options, id, kind, close }]);
  });
}

async function tell(kind: 'warning' | 'error', body: string, title?: string): Promise<void> {
  // Two failed requests with one cause should not need two clicks.
  if (queue.some((p) => p.kind === kind && p.body === body)) return;
  await show(kind, { body, title });
}

export const popup = {
  /** True only when the person pressed the confirm button. */
  confirm: (options: ConfirmOptions) => show('confirm', options),
  warning: (body: string, title?: string) => tell('warning', body, title),
  error: (body: string, title?: string) => tell('error', body, title),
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
