import type { Metadata } from 'next';
import { ClosedState } from '../../../../components/shop/ClosedState';
import { CustomerResetForm } from '../../../../components/shop/CustomerResetForm';
import { requireShop } from '../../../../lib/shop-page';

export const metadata: Metadata = { robots: { index: false }, referrer: 'no-referrer' };

export default async function ResetPasswordPage({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await requireShop(params);
  if (shop.closedReason === 'SUSPENDED') return <ClosedState />;
  return <CustomerResetForm slug={shop.slug} />;
}
