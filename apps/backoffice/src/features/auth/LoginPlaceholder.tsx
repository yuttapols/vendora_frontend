import { useTranslation } from 'react-i18next';

/** Route target for RequireAuth; the real form lands in VDR-136. */
export function LoginPlaceholder() {
  const { t } = useTranslation();
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <h1 className="text-2xl font-semibold">{t('login.title')}</h1>
    </main>
  );
}
