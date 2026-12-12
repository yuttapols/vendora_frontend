import { Card, EmptyState } from '@vendora/ui';
import { LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../layouts/PageHeader';
import { useAuth } from '../../lib/auth-store';

/** Iteration 1 has no dashboard data yet (doc 04 §3.1 cards arrive with orders/payments). */
export function DashboardPlaceholder() {
  const { t } = useTranslation();
  const name = useAuth((s) => s.me?.user?.fullName || s.me?.user?.email || '');
  return (
    <>
      <PageHeader subtitle={t('dashboard.greeting', { name })} />
      <Card className="h-auto">
        <EmptyState
          icon={<LayoutDashboard />}
          title={t('dashboard.placeholderTitle')}
          body={t('dashboard.placeholderBody')}
        />
      </Card>
    </>
  );
}
