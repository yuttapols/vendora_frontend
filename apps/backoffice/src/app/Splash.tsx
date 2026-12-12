import { cn } from '@vendora/ui';
import { useTranslation } from 'react-i18next';

/** Shown while /auth/refresh is in flight after a reload, so the login page never flashes (Review Focus #3). `brand` before a page in those colours. */
export function Splash({ brand = false }: { brand?: boolean }) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('grid min-h-dvh place-items-center', brand ? 'brand' : 'bg-background')}
    >
      <div className="flex flex-col items-center gap-3">
        <img src="/admin/icon.svg" alt="" width={48} height={48} className="size-12" />
        <span className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span className="sr-only">{t('loading')}</span>
      </div>
    </div>
  );
}
