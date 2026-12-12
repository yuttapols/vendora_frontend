export type Activity = 'idle' | 'read' | 'write';

// Calls nobody waits for: the texts of the app, renewing the session, and the check while typing a shop's URL.
const BACKGROUND = /\/(messages|refresh|slug-availability)$/;

const running = { read: 0, write: 0 };
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

/** Whether any API call is running now. Every client made by createApiClient counts here, so no page has to. */
export const activity = {
  current: (): Activity => (running.write ? 'write' : running.read ? 'read' : 'idle'),
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};

export async function tracked<T>(request: Request, send: () => Promise<T>): Promise<T> {
  // On the server one process serves everybody, so there is nothing to show.
  if (typeof window === 'undefined' || BACKGROUND.test(new URL(request.url).pathname)) return send();
  const kind = request.method === 'GET' ? 'read' : 'write';
  running[kind]++;
  tell();
  try {
    return await send();
  } finally {
    running[kind]--;
    tell();
  }
}
