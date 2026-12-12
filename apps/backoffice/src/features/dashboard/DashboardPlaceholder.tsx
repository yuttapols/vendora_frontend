import { Card } from '@vendora/ui';
import { LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../lib/auth-store';

/** Iteration 1 has no dashboard data yet (doc 04 §3.1 cards arrive with orders/payments). */
export function DashboardPlaceholder() {
  const { t } = useTranslation();
  const name = useAuth((s) => s.me?.user?.fullName || s.me?.user?.email || '');
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <p className="text-2xl font-semibold break-words">{t('dashboard.greeting', { name })}</p>
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-primary-100 text-primary-700">
          <LayoutDashboard aria-hidden className="size-6" />
        </span>
        <h2 className="text-lg font-semibold">{t('dashboard.placeholderTitle')}</h2>
        <p className="max-w-md text-sm text-muted-foreground">{t('dashboard.placeholderBody')}</p>
      </Card>
    </div>
  );
}
