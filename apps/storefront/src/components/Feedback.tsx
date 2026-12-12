'use client';

import { activity } from '@vendora/api-client';
import { LoadingOverlay } from '@vendora/ui/loading';
import { toastQueue } from '@vendora/ui/toast';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

// Most visitors never see a toast, so its code is loaded with the first one.
const Toaster = dynamic(() => import('@vendora/ui/toaster').then((m) => m.Toaster), { ssr: false });

/** Where toast.*() appears, and the loading dots for every API call. Once per page, below its colours. */
export function Feedback() {
  const t = useTranslations('common');
  const [needed, setNeeded] = useState(false);
  useEffect(() => {
    const check = () => toastQueue.waiting() && setNeeded(true);
    check();
    return toastQueue.subscribe(check);
  }, []);
  return (
    <>
      {needed ? (
        <Toaster
          labels={{
            success: t('toast.success'),
            info: t('toast.info'),
            warning: t('toast.warning'),
            danger: t('toast.danger'),
            now: t('toast.now'),
            close: t('toast.close'),
          }}
        />
      ) : null}
      <LoadingOverlay activity={activity} label={t('loading')} />
    </>
  );
}
