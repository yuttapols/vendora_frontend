import { ClosedState } from '../../../../components/shop/ClosedState';
import { CustomerAuthForm } from '../../../../components/shop/CustomerAuthForm';
import { requireShop } from '../../../../lib/shop-page';

export default async function RegisterPage({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await requireShop(params);
  if (shop.closedReason === 'SUSPENDED') return <ClosedState />;
  return <CustomerAuthForm slug={shop.slug} mode="register" />;
}
