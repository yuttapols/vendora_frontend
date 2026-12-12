import { Button } from '@vendora/ui';
import { LinkIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

/** Shown for a missing, used or expired one-time link (ER-001-007). */
export function LinkExpired({ action }: { action?: ReactNode }) {
  const { t } = useTranslation('auth');
  return (
    <div data-testid="link-expired" className="flex flex-col items-center gap-4 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-warning-soft text-warning">
        <LinkIcon aria-hidden className="size-6" />
      </span>
      <div>
        <h2 className="font-semibold text-foreground">{t('link.expiredTitle')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('link.expiredBody')}</p>
      </div>
      {action ?? (
        <Button asChild variant="secondary" className="w-full">
          <Link to="/login">{t('backToLogin')}</Link>
        </Button>
      )}
    </div>
  );
}
