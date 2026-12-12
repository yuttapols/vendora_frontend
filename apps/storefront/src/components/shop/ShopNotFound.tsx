import { SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Same page for an unknown and an unpublished shop, so it does not reveal which one it is. */
export function ShopNotFound() {
  const t = useTranslations('shop.notFound');
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <SearchX aria-hidden className="size-12 text-muted-foreground" />
      <h1 className="text-xl font-bold">{t('title')}</h1>
      <p className="text-muted-foreground">{t('body')}</p>
    </div>
  );
}
