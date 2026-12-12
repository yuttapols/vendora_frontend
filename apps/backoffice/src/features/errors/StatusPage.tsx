import { Button } from '@vendora/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function StatusPage({ kind }: { kind: 'forbidden' | 'notFound' }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div className="space-y-3">
        <p className="text-5xl font-bold text-primary-readable">{kind === 'forbidden' ? 403 : 404}</p>
        <h1 className="text-xl font-semibold">{t(`${kind}.title`)}</h1>
        {kind === 'forbidden' && <p className="text-muted-foreground">{t('forbidden.body')}</p>}
        <Button asChild variant="secondary">
          <Link to="/">{t(`${kind}.back`)}</Link>
        </Button>
      </div>
    </div>
  );
}
