import { ShopHome } from '../../../components/shop/ShopHome';
import { openShop, requireShop, shopMenu } from '../../../lib/shop-page';

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await requireShop(params);
  const { locale } = await openShop(params); // the same cached shop; only the language is new here
  return <ShopHome shop={shop} menu={await shopMenu(shop, locale)} now={new Date()} />;
}
