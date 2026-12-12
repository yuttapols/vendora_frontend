import { useEffect, useState } from 'react';
import { slugAvailability } from './api';

export type SlugState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'ok'; normalized: string }
  | { kind: 'bad'; normalized: string; key: string };

const REASON: Record<string, string> = {
  INVALID_FORMAT: 'validation.pattern.slug',
  RESERVED: 'error.SLUG_RESERVED',
  TAKEN: 'error.SLUG_TAKEN',
};

/** Live availability (BR-C1), asked 400 ms after the last keystroke; a late answer for an old slug is dropped. */
export function useSlugCheck(slug: string): SlugState {
  const [state, setState] = useState<SlugState>({ kind: 'idle' });
  useEffect(() => {
    if (slug.length < 3) {
      setState({ kind: 'idle' });
      return;
    }
    setState({ kind: 'checking' });
    let cancelled = false;
    const id = setTimeout(() => {
      slugAvailability(slug)
        .then((r) => {
          if (cancelled) return;
          const normalized = r.normalized ?? slug;
          setState(
            r.available
              ? { kind: 'ok', normalized }
              : { kind: 'bad', normalized, key: REASON[r.reason ?? ''] ?? 'error.SLUG_TAKEN' },
          );
        })
        // The check is a convenience: signup itself still reports a taken slug.
        .catch(() => !cancelled && setState({ kind: 'idle' }));
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [slug]);
  return state;
}
