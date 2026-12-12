'use client';

import { useEffect, type CSSProperties } from 'react';
import { toast as sonner, Toaster as Sonner } from 'sonner';
import { Notice, type NoticeTone } from './notice';
import { toastQueue, type ToastRequest } from './toast';

/** Titles used when the caller gives none, and the words every toast has. */
export type ToastLabels = Record<NoticeTone | 'now' | 'close', string>;

/** Mount once per app. Top right; on a phone across the top. */
export function Toaster({ labels }: { labels: ToastLabels }) {
  useEffect(() => {
    const show = ({ tone, text, title, icon }: ToastRequest) =>
      void sonner.custom(
        (id) => (
          <Notice
            tone={tone}
            title={title ?? labels[tone]}
            icon={icon}
            time={labels.now}
            close={{ label: labels.close, onClick: () => sonner.dismiss(id) }}
            className="w-full shadow-lg"
          >
            {text}
          </Notice>
        ),
        // the same message twice is one toast; there is more time to read what went wrong
        { id: `${tone}:${text}`, duration: tone === 'danger' ? 8000 : 5000 },
      );
    return toastQueue.connect({ show, clear: () => void sonner.dismiss() });
  }, [labels]);
  return (
    <Sonner
      position="top-right"
      toastOptions={{ unstyled: true, className: 'pointer-events-auto w-full' }}
      style={{ '--width': '26rem' } as CSSProperties}
    />
  );
}
