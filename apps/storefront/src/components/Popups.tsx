'use client';

import { popupQueue } from '@vendora/ui/popup';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useState, useSyncExternalStore } from 'react';

// Most visitors never see a popup, so its code is loaded with the first one.
const PopupHost = dynamic(() => import('@vendora/ui/popup-host').then((m) => m.PopupHost), { ssr: false });

/** Draws popup.error / popup.warning / popup.confirm, inside the shop's frame so it has the shop's colours. */
export function Popups() {
  const t = useTranslations('common.popup');
  const open = useSyncExternalStore(popupQueue.subscribe, popupQueue.current, () => null) !== null;
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setContainer}>
      {open ? (
        <PopupHost
          container={container}
          labels={{
            ok: t('ok'),
            confirm: t('confirm'),
            cancel: t('cancel'),
            error: t('error'),
            warning: t('warning'),
          }}
        />
      ) : null}
    </div>
  );
}
