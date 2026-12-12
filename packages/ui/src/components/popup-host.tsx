'use client';

import { AlertDialog } from 'radix-ui';
import { useSyncExternalStore } from 'react';
import { cn } from '../cn';
import { Button } from './button';
import { popupQueue } from './popup';

export interface PopupLabels {
  ok: string;
  confirm: string;
  cancel: string;
  /** Titles used when the caller gives none. */
  error: string;
  warning: string;
}

const MARK = {
  confirm: null,
  warning: 'bg-warning/15 text-warning',
  error: 'bg-danger/15 text-danger',
} as const;

/**
 * Mount once per app, or inside `container` when the colours are set on an element below <body>.
 * Focus starts on "cancel" (or "ok"), so Enter never confirms by accident.
 */
export function PopupHost({ labels, container }: { labels: PopupLabels; container?: HTMLElement | null }) {
  const popup = useSyncExternalStore(popupQueue.subscribe, popupQueue.current, () => null);
  if (!popup) return null;
  const { kind, body, danger, close } = popup;
  const title = popup.title ?? (kind === 'error' ? labels.error : labels.warning);
  const mark = MARK[kind];
  return (
    // keyed: the next popup in the queue must take the focus again
    <AlertDialog.Root key={popup.id} open onOpenChange={(open) => (open ? null : close(false))}>
      <AlertDialog.Portal container={container}>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] bg-black/50" />
        <AlertDialog.Content
          {...(body ? {} : { 'aria-describedby': undefined })}
          className="fixed top-1/2 left-1/2 z-[60] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-card bg-surface p-6 text-foreground shadow-xl focus:outline-none"
        >
          <div className="flex items-start gap-3">
            {mark ? (
              <span
                aria-hidden
                className={cn('grid size-9 shrink-0 place-items-center rounded-full text-lg font-bold', mark)}
              >
                {'!'}
              </span>
            ) : null}
            <div className="min-w-0 flex-1 break-words">
              <AlertDialog.Title className="font-display text-lg font-bold">{title}</AlertDialog.Title>
              {body ? (
                <AlertDialog.Description className="mt-1 text-sm text-muted-foreground">
                  {body}
                </AlertDialog.Description>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button variant={kind === 'confirm' ? 'secondary' : 'primary'}>
                {kind === 'confirm' ? labels.cancel : labels.ok}
              </Button>
            </AlertDialog.Cancel>
            {kind === 'confirm' ? (
              <Button variant={danger ? 'danger' : 'primary'} onClick={() => close(true)}>
                {popup.confirmLabel ?? labels.confirm}
              </Button>
            ) : null}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
