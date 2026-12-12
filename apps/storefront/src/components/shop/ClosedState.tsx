import { Store } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** A suspended shop: only this message. Customers are never told why (doc 04, States). */
export function ClosedState() {
  const t = useTranslations('shop');
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <Store aria-hidden className="size-12 text-muted-foreground" />
      <h1 className="text-xl font-bold">{t('closedTemporarily')}</h1>
    </div>
  );
}
