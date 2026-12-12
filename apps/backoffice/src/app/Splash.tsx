import { cn, LoadingDots } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

/** Shown while /auth/refresh is in flight after a reload, so the login page never flashes (Review Focus #3). `brand` before a page in those colours. */
export function Splash({ brand = false }: { brand?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={cn('grid min-h-dvh place-items-center', brand ? 'brand' : 'bg-background')}>
      <div className="flex flex-col items-center gap-6">
        <img src="/admin/icon.svg" alt="" width={48} height={48} className="size-12" />
        <LoadingDots label={t('loading')} />
      </div>
    </div>
  );
}
