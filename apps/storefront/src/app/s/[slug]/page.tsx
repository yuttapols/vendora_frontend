import { ShopHome } from '../../../components/shop/ShopHome';
import { requireShop } from '../../../lib/shop-page';

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  return <ShopHome shop={await requireShop(params)} now={new Date()} />;
}
