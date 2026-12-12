import { useTranslation } from 'react-i18next';

/** Shown while /auth/refresh is in flight after a reload, so the login page never flashes (Review Focus #3). */
export function Splash() {
  const { t } = useTranslation();
  return (
    <div role="status" aria-live="polite" className="grid min-h-dvh place-items-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-brand-navy text-xl font-bold text-white">
          V
        </span>
        <span className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span className="sr-only">{t('loading')}</span>
      </div>
    </div>
  );
}
